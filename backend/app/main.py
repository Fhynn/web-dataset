from __future__ import annotations

import logging
import re
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse, Response, StreamingResponse

from app.config import (
    ALLOWED_ORIGIN_REGEX,
    ALLOWED_ORIGINS,
    ALLOWED_ORIGINS_FROM_ENV,
    MAX_UPLOAD_BYTES,
)
from app.schemas import AskDatasetRequest, CleaningRequest
from app.services.cleaner import CleaningError, apply_cleaning, build_report_pdf
from app.services.profiler import CSVValidationError, profile_dataset, read_csv_upload
from app.services.recommender import ai_status, build_recommendations
from app.services.storage import create_session, get_session, list_sessions, save_session, storage_status


logger = logging.getLogger("cleanset.cors")

# A wildcard origin cannot be combined with credentialed CORS responses, so the
# browser would reject every credentialed request. Disable credentials in that case.
ALLOW_CREDENTIALS = "*" not in ALLOWED_ORIGINS


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if not ALLOWED_ORIGINS_FROM_ENV and ALLOWED_ORIGIN_REGEX is None:
        logger.warning(
            "CLEANSET_ALLOWED_ORIGINS is not set; only localhost defaults %s are allowed. "
            "A deployed frontend on another origin will be blocked by CORS. "
            "Set CLEANSET_ALLOWED_ORIGINS to your frontend URL(s) in production.",
            ALLOWED_ORIGINS,
        )
    else:
        logger.info("CORS allowed origins: %s", ALLOWED_ORIGINS)
        if ALLOWED_ORIGIN_REGEX:
            logger.info("CORS allowed origin regex: %s", ALLOWED_ORIGIN_REGEX)
    if "*" in ALLOWED_ORIGINS:
        logger.warning("CORS origin '*' is set; allow_credentials is disabled for spec compliance.")
    yield


app = FastAPI(
    title="CleanSet AI Backend",
    description="CSV profiling, AI-ready recommendations, cleaning execution, and exports.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=ALLOW_CREDENTIALS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
@app.get("/api/v1/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "cleanset-ai-backend"}


@app.get("/api/v1/status")
def status() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "cleanset-ai-backend",
        "storage": storage_status(),
        "ai": ai_status(),
        "max_upload_mb": round(MAX_UPLOAD_BYTES / 1024 / 1024),
        "cors": {
            "allowed_origins": ALLOWED_ORIGINS,
            "allowed_origin_regex": ALLOWED_ORIGIN_REGEX,
            "configured_from_env": ALLOWED_ORIGINS_FROM_ENV,
            "allow_credentials": ALLOW_CREDENTIALS,
        },
    }


@app.get("/api/v1/sessions")
def sessions() -> dict[str, Any]:
    return {"sessions": list_sessions()}


@app.get("/api/v1/sessions/{session_id}")
def session_detail(session_id: str) -> dict[str, Any]:
    session = load_session_or_404(session_id)
    return serialize_session_detail(session)


@app.post("/api/v1/datasets/upload")
async def upload_dataset(file: UploadFile = File(...)) -> dict[str, Any]:
    filename = file.filename or "dataset.csv"
    if not filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        limit_mb = round(MAX_UPLOAD_BYTES / 1024 / 1024)
        raise HTTPException(status_code=413, detail=f"CSV file exceeds the {limit_mb}MB limit.")

    try:
        dataframe = read_csv_upload(content)
        profile = profile_dataset(dataframe, filename=filename)
    except CSVValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    session = create_session(filename, dataframe, profile)
    recommendations = build_recommendations(profile)
    session.recommendations = recommendations
    save_session(session)

    return {
        "session_id": session.id,
        "filename": filename,
        "file_size": len(content),
        "status": "ready_for_profiling",
        "profile": profile,
        "recommendations": recommendations,
    }


@app.get("/api/v1/datasets/{session_id}/profile")
def get_profile(session_id: str) -> dict[str, Any]:
    session = load_session_or_404(session_id)
    return {"session_id": session.id, "profile": session.profile}


@app.get("/api/v1/datasets/{session_id}/recommendations")
def get_recommendations(session_id: str) -> dict[str, Any]:
    session = load_session_or_404(session_id)
    if session.recommendations is None:
        session.recommendations = build_recommendations(session.profile)
    return {"session_id": session.id, **session.recommendations}


@app.post("/api/v1/datasets/{session_id}/clean")
def clean_dataset(session_id: str, request: CleaningRequest) -> dict[str, Any]:
    session = load_session_or_404(session_id)
    selections = [selection.model_dump() for selection in request.selections]

    if not selections:
        recommendations = session.recommendations or build_recommendations(session.profile)
        selections = [
            {
                "column": recommendation["column"],
                "method": recommendation["recommended_method"],
                "constant_value": None,
            }
            for recommendation in recommendations["recommendations"]
        ]

    try:
        cleaned_dataframe, result = apply_cleaning(
            session.raw_dataframe,
            session.profile,
            selections,
            filename=session.filename,
        )
    except CleaningError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    session.cleaned_dataframe = cleaned_dataframe
    session.cleaned_profile = profile_dataset(cleaned_dataframe, filename=session.filename)
    session.cleaning_result = result
    save_session(session)

    return {"session_id": session.id, **result}


@app.get("/api/v1/datasets/{session_id}/downloads/cleaned.csv")
def download_cleaned_csv(session_id: str) -> StreamingResponse:
    session = load_session_or_404(session_id)
    ensure_cleaned(session)
    assert session.cleaned_dataframe is not None
    csv_bytes = session.cleaned_dataframe.to_csv(index=False).encode("utf-8")
    return StreamingResponse(
        iter([csv_bytes]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="cleaned_dataset.csv"'},
    )


@app.get("/api/v1/datasets/{session_id}/downloads/report.txt")
def download_report(session_id: str) -> PlainTextResponse:
    session = load_session_or_404(session_id)
    ensure_cleaned(session)
    assert session.cleaning_result is not None
    return PlainTextResponse(
        session.cleaning_result["cleaning_report"],
        media_type="text/plain",
        headers={"Content-Disposition": 'attachment; filename="cleaning_report.txt"'},
    )


@app.get("/api/v1/datasets/{session_id}/downloads/report.pdf")
def download_report_pdf(session_id: str) -> Response:
    session = load_session_or_404(session_id)
    ensure_cleaned(session)
    assert session.cleaning_result is not None
    return Response(
        build_report_pdf(session.cleaning_result["cleaning_report"]),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="cleaning_report.pdf"'},
    )


@app.get("/api/v1/datasets/{session_id}/downloads/cleaning_log.json")
def download_cleaning_log(session_id: str) -> JSONResponse:
    session = load_session_or_404(session_id)
    ensure_cleaned(session)
    assert session.cleaning_result is not None
    return JSONResponse(
        content=session.cleaning_result["cleaning_log"],
        headers={"Content-Disposition": 'attachment; filename="cleaning_log.json"'},
    )


@app.post("/api/v1/datasets/{session_id}/ask")
def ask_dataset(session_id: str, request: AskDatasetRequest) -> dict[str, Any]:
    session = load_session_or_404(session_id)
    question = request.question.lower()
    profile = session.cleaned_profile or session.profile
    summary = profile["summary"]
    riskiest_columns = [
        column
        for column in profile["columns"]
        if column["risk_level"] in {"High", "Critical"}
    ]

    if _matches_any(question, ("siap", "ready", "machine learning")):
        answer = (
            "Dataset is closer to ML-ready after missing values and target/ID handling are reviewed. "
            f"Current health score is {summary['health_score']} with "
            f"{summary['total_missing']} missing values remaining."
        )
    elif _matches_any(question, ("risiko", "risk", "bermasalah")):
        names = ", ".join(column["name"] for column in riskiest_columns[:5]) or "none"
        answer = f"Highest-risk columns: {names}."
    elif _matches_any(question, ("missing", "kosong")):
        answer = (
            f"Dataset has {summary['total_missing']} missing values across "
            f"{summary['columns_with_missing']} columns."
        )
    else:
        answer = (
            "I can answer from the dataset profile summary: rows, columns, missing values, "
            "risk columns, likely ID/target columns, and cleaning impact."
        )

    return {
        "session_id": session.id,
        "question": request.question,
        "answer": answer,
        "source": "profile_summary",
    }


def _matches_any(text: str, keywords: tuple[str, ...]) -> bool:
    """Whole-word/phrase match so 'ready' does not fire on 'already', etc."""
    return any(re.search(rf"\b{re.escape(keyword)}\b", text) for keyword in keywords)


def load_session_or_404(session_id: str):
    try:
        return get_session(session_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Dataset session not found.") from exc


def ensure_cleaned(session) -> None:
    if session.cleaning_result is None or session.cleaned_dataframe is None:
        raise HTTPException(status_code=409, detail="Cleaning has not been applied for this session.")


def serialize_session_detail(session) -> dict[str, Any]:
    return {
        "session_id": session.id,
        "filename": session.filename,
        "uploaded_at": session.uploaded_at.isoformat(),
        "profile": session.profile,
        "recommendations": session.recommendations,
        "cleaned_profile": session.cleaned_profile,
        "cleaning_result": session.cleaning_result,
        "has_cleaning_result": session.cleaning_result is not None,
    }
