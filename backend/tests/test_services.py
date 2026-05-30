from __future__ import annotations

import sys
import os
from pathlib import Path

import pandas as pd
import pytest

os.environ.setdefault("CLEANSET_STORAGE_BACKEND", "memory")

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.cleaner import apply_cleaning, build_report_pdf
from app.services.profiler import CSVValidationError, profile_dataset, read_csv_upload
from app.services.recommender import build_recommendations
from app.services.storage import LocalSessionStore
from app.services.storage import build_firestore_document, build_summary_from_firestore_document


def test_profile_recommend_and_clean_numeric_missing_values() -> None:
    dataframe = pd.DataFrame(
        {
            "customer_id": [1, 2, 3, 4],
            "age": [20, None, 22, 100],
            "city": ["Jakarta", None, "Jakarta", "Bandung"],
            "churn": [0, 1, None, 0],
        }
    )

    profile = profile_dataset(dataframe, filename="sample.csv")
    recommendations = build_recommendations(profile)

    assert profile["summary"]["rows"] == 4
    assert profile["summary"]["total_missing"] == 3
    assert any(item["column"] == "age" for item in recommendations["recommendations"])

    selections = [
        {"column": "age", "method": "Median"},
        {"column": "city", "method": "Unknown"},
        {"column": "churn", "method": "Drop Rows"},
        {"column": "customer_id", "method": "Skip Column"},
    ]
    cleaned, result = apply_cleaning(dataframe, profile, selections, filename="sample.csv")

    assert len(cleaned) == 3
    assert result["totals"]["cells_filled"] == 2
    assert result["before_after_metrics"]["missing_values"]["after"] == 0


def test_csv_upload_requires_data_row() -> None:
    with pytest.raises(CSVValidationError):
        read_csv_upload(b"age,city\n")


def test_local_session_store_persists_cleaning_result(tmp_path: Path) -> None:
    dataframe = pd.DataFrame({"age": [20, None, 40], "city": ["Jakarta", None, "Bandung"]})
    profile = profile_dataset(dataframe, filename="sample.csv")
    store = LocalSessionStore(str(tmp_path))
    session = store.create_session("sample.csv", dataframe, profile)
    session.recommendations = build_recommendations(profile)

    cleaned, result = apply_cleaning(
        dataframe,
        profile,
        [
            {"column": "age", "method": "Median"},
            {"column": "city", "method": "Unknown"},
        ],
        filename="sample.csv",
    )
    session.cleaned_dataframe = cleaned
    session.cleaned_profile = profile_dataset(cleaned, filename="sample.csv")
    session.cleaning_result = result
    store.save_session(session)

    reloaded_store = LocalSessionStore(str(tmp_path))
    reloaded = reloaded_store.get_session(session.id)

    assert reloaded.filename == "sample.csv"
    assert reloaded.cleaning_result is not None
    assert reloaded.cleaned_dataframe is not None
    assert reloaded.cleaning_result["before_after_metrics"]["missing_values"]["after"] == 0


def test_report_pdf_builder_returns_pdf_bytes() -> None:
    pdf = build_report_pdf("CleanSet AI Cleaning Report\nMissing Values: 2 -> 0")

    assert pdf.startswith(b"%PDF-1.4")
    assert b"%%EOF" in pdf


def test_firestore_document_stores_summary_not_full_profile() -> None:
    dataframe = pd.DataFrame({"age": [20, None, 40]})
    profile = profile_dataset(dataframe, filename="sample.csv")
    cleaned, result = apply_cleaning(
        dataframe,
        profile,
        [{"column": "age", "method": "Median"}],
        filename="sample.csv",
    )
    cleaned_profile = profile_dataset(cleaned, filename="sample.csv")
    metadata = {
        "id": "session-1",
        "filename": "sample.csv",
        "uploaded_at": "2026-05-30T00:00:00+00:00",
        "profile": profile,
        "recommendations": None,
        "cleaned_profile": cleaned_profile,
        "cleaning_result": result,
    }

    document = build_firestore_document(
        metadata,
        bucket_name="bucket",
        metadata_object="sessions/session-1/metadata.json",
        raw_object="sessions/session-1/raw.csv",
        cleaned_object="sessions/session-1/cleaned.csv",
    )
    summary = build_summary_from_firestore_document(document)

    assert "profile" not in document
    assert document["storage"]["metadata_object"].endswith("metadata.json")
    assert summary["session_id"] == "session-1"
    assert summary["missing_after"] == 0
