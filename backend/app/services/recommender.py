from __future__ import annotations

import json
import re
from typing import Any
from urllib import error, request

from app.config import AI_PROVIDER, GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TIMEOUT_SECONDS


METHODS = {
    "Mean",
    "Median",
    "Mode",
    "Unknown",
    "Constant Value",
    "Forward Fill",
    "Backward Fill",
    "Interpolation",
    "Drop Rows",
    "Drop Column",
    "Skip",
    "Skip Column",
}


def build_recommendations(profile: dict[str, Any]) -> dict[str, Any]:
    fallback = build_rule_based_recommendations(profile)
    if AI_PROVIDER != "gemini" or not GEMINI_API_KEY:
        return fallback

    try:
        return build_gemini_recommendations(profile, fallback)
    except (GeminiRecommendationError, OSError, ValueError, KeyError, json.JSONDecodeError) as exc:
        fallback["ai_error"] = str(exc)
        fallback["fallback_used"] = True
        return fallback


def build_rule_based_recommendations(profile: dict[str, Any]) -> dict[str, Any]:
    columns = profile["columns"]
    recommendations = [
        build_column_recommendation(column)
        for column in columns
        if should_include_column(column)
    ]

    return {
        "generated_by": "rule_based_fallback",
        "ai_available": False,
        "model": None,
        "fallback_used": False,
        "dataset_understanding": build_dataset_understanding(profile),
        "cleaning_plan": build_cleaning_plan(recommendations),
        "recommendations": recommendations,
        "risk_warnings": build_global_risk_warnings(profile, recommendations),
    }


class GeminiRecommendationError(RuntimeError):
    """Raised when Gemini cannot produce a usable recommendation payload."""


def build_gemini_recommendations(
    profile: dict[str, Any],
    fallback: dict[str, Any],
) -> dict[str, Any]:
    prompt = build_gemini_prompt(profile, fallback["recommendations"])
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.2,
        },
    }
    endpoint = (
        "https://generativelanguage.googleapis.com/v1beta/"
        f"models/{GEMINI_MODEL}:generateContent"
    )
    body = json.dumps(payload).encode("utf-8")
    gemini_request = request.Request(
        endpoint,
        data=body,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": GEMINI_API_KEY,
        },
        method="POST",
    )

    try:
        with request.urlopen(gemini_request, timeout=GEMINI_TIMEOUT_SECONDS) as response:
            response_payload = json.loads(response.read().decode("utf-8"))
    except error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise GeminiRecommendationError(f"Gemini API returned {exc.code}: {detail[:500]}") from exc

    text = extract_gemini_text(response_payload)
    ai_payload = json.loads(extract_json_object(text))
    return normalize_ai_payload(ai_payload, profile, fallback)


def build_gemini_prompt(profile: dict[str, Any], fallback_recommendations: list[dict[str, Any]]) -> str:
    summary = {
        "summary": profile["summary"],
        "columns": [
            {
                "name": column["name"],
                "detected_type": column["detected_type"],
                "missing_count": column["missing_count"],
                "missing_percent": column["missing_percent"],
                "unique_values": column["unique_values"],
                "sample_values": column["sample_values"][:5],
                "numeric_stats": column["numeric_stats"],
                "outlier_count": column["outlier_count"],
                "possible_id": column["possible_id"],
                "possible_target": column["possible_target"],
                "risk_level": column["risk_level"],
                "notes": column["notes"],
            }
            for column in profile["columns"]
        ],
        "duplicate_rows": profile["summary"]["duplicate_rows"],
        "issues": profile["issues"][:20],
        "rule_based_baseline": fallback_recommendations,
    }
    return (
        "You are CleanSet AI, a cautious CSV data-cleaning assistant. "
        "You receive only dataset profile summaries, never raw CSV rows. "
        "Return strict JSON with keys: dataset_understanding, cleaning_plan, "
        "recommendations, risk_warnings. Recommendations must use only these methods: "
        f"{sorted(METHODS)}. For each recommendation include column, type, problem, "
        "recommended_method, confidence, reason, risk_warning, alternative_method, "
        "missing_count, missing_percent, risk_level. Do not recommend imputing ID columns. "
        "Do not recommend imputing likely target labels. Prefer conservative methods when uncertain.\n\n"
        f"Dataset profile summary JSON:\n{json.dumps(summary, ensure_ascii=True, default=str)}"
    )


def extract_gemini_text(response_payload: dict[str, Any]) -> str:
    candidates = response_payload.get("candidates") or []
    if not candidates:
        raise GeminiRecommendationError("Gemini returned no candidates.")

    parts = candidates[0].get("content", {}).get("parts", [])
    text = "".join(str(part.get("text", "")) for part in parts).strip()
    if not text:
        raise GeminiRecommendationError("Gemini returned an empty response.")
    return text


def extract_json_object(text: str) -> str:
    stripped = text.strip()
    if stripped.startswith("{") and stripped.endswith("}"):
        return stripped

    fenced_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", stripped, re.DOTALL)
    if fenced_match:
        return fenced_match.group(1)

    object_match = re.search(r"(\{.*\})", stripped, re.DOTALL)
    if object_match:
        return object_match.group(1)

    raise GeminiRecommendationError("Gemini response did not contain JSON.")


def normalize_ai_payload(
    ai_payload: dict[str, Any],
    profile: dict[str, Any],
    fallback: dict[str, Any],
) -> dict[str, Any]:
    columns_by_name = {column["name"]: column for column in profile["columns"]}
    fallback_by_column = {
        recommendation["column"]: recommendation
        for recommendation in fallback["recommendations"]
    }
    normalized_recommendations: list[dict[str, Any]] = []

    for fallback_recommendation in fallback["recommendations"]:
        column_name = fallback_recommendation["column"]
        ai_recommendation = find_ai_recommendation(ai_payload, column_name)
        if not ai_recommendation:
            normalized_recommendations.append(fallback_recommendation)
            continue

        method = str(ai_recommendation.get("recommended_method", "")).strip()
        if method not in METHODS:
            method = fallback_recommendation["recommended_method"]

        column_profile = columns_by_name[column_name]
        normalized_recommendations.append(
            {
                "column": column_name,
                "type": str(ai_recommendation.get("type") or fallback_recommendation["type"]),
                "problem": str(ai_recommendation.get("problem") or fallback_recommendation["problem"]),
                "recommended_method": method,
                "confidence": clamp_confidence(ai_recommendation.get("confidence")),
                "reason": str(ai_recommendation.get("reason") or fallback_recommendation["reason"]),
                "risk_warning": str(
                    ai_recommendation.get("risk_warning")
                    or fallback_recommendation["risk_warning"]
                ),
                "alternative_method": normalize_alternative_method(
                    ai_recommendation.get("alternative_method"),
                    fallback_recommendation["alternative_method"],
                ),
                "missing_count": column_profile["missing_count"],
                "missing_percent": column_profile["missing_percent"],
                "risk_level": column_profile["risk_level"],
            }
        )

    risk_warnings = ai_payload.get("risk_warnings")
    if not isinstance(risk_warnings, list) or not risk_warnings:
        risk_warnings = build_global_risk_warnings(profile, normalized_recommendations)

    return {
        "generated_by": "gemini",
        "ai_available": True,
        "model": GEMINI_MODEL,
        "fallback_used": False,
        "dataset_understanding": str(
            ai_payload.get("dataset_understanding") or fallback["dataset_understanding"]
        ),
        "cleaning_plan": normalize_string_list(
            ai_payload.get("cleaning_plan"),
            build_cleaning_plan(normalized_recommendations),
        ),
        "recommendations": normalized_recommendations or list(fallback_by_column.values()),
        "risk_warnings": normalize_string_list(
            risk_warnings,
            build_global_risk_warnings(profile, normalized_recommendations),
        ),
    }


def find_ai_recommendation(ai_payload: dict[str, Any], column_name: str) -> dict[str, Any] | None:
    recommendations = ai_payload.get("recommendations")
    if not isinstance(recommendations, list):
        return None
    for recommendation in recommendations:
        if isinstance(recommendation, dict) and recommendation.get("column") == column_name:
            return recommendation
    return None


def clamp_confidence(value: Any) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.75
    return max(0.0, min(1.0, round(number, 2)))


def normalize_alternative_method(value: Any, fallback: str) -> str:
    method = str(value or "").strip()
    return method if method in METHODS else fallback


def normalize_string_list(value: Any, fallback: list[str]) -> list[str]:
    if not isinstance(value, list):
        return fallback
    normalized = [str(item).strip() for item in value if str(item).strip()]
    return normalized or fallback


def ai_status() -> dict[str, Any]:
    return {
        "provider": AI_PROVIDER,
        "gemini_configured": bool(GEMINI_API_KEY),
        "model": GEMINI_MODEL if GEMINI_API_KEY else None,
    }


def should_include_column(column: dict[str, Any]) -> bool:
    return bool(
        column["missing_count"] > 0
        or column["possible_id"]
        or column["possible_target"]
        or column["outlier_count"] > 0
    )


def build_column_recommendation(column: dict[str, Any]) -> dict[str, Any]:
    method, confidence, reason, warning, alternative = recommend_method(column)
    problem_parts: list[str] = []
    if column["missing_count"] > 0:
        problem_parts.append(f"{column['missing_percent']}% missing")
    if column["possible_id"]:
        problem_parts.append("likely ID")
    if column["possible_target"]:
        problem_parts.append("possible target")
    if column["outlier_count"] > 0:
        problem_parts.append(f"{column['outlier_count']} outliers")

    return {
        "column": column["name"],
        "type": column["detected_type"],
        "problem": ", ".join(problem_parts) if problem_parts else "No blocking issue",
        "recommended_method": method,
        "confidence": confidence,
        "reason": reason,
        "risk_warning": warning,
        "alternative_method": alternative,
        "missing_count": column["missing_count"],
        "missing_percent": column["missing_percent"],
        "risk_level": column["risk_level"],
    }


def recommend_method(column: dict[str, Any]) -> tuple[str, float, str, str, str]:
    column_type = column["detected_type"]
    missing_percent = column["missing_percent"]

    if column["possible_id"]:
        return (
            "Skip Column",
            0.94,
            "ID-like columns should not be imputed because generated values can break row identity.",
            "Do not fill ID columns unless you have a trusted business rule.",
            "Drop Column",
        )

    if column["possible_target"] and column["missing_count"] > 0:
        return (
            "Drop Rows",
            0.9,
            "Missing labels can bias supervised learning if they are guessed.",
            "Dropping target-missing rows can reduce dataset size; review row loss first.",
            "Skip Column",
        )

    if column["missing_count"] == 0:
        return (
            "Skip Column",
            0.86,
            "No missing values need cleaning for this column.",
            "Keep monitoring type and outlier issues before modeling.",
            "Drop Column",
        )

    if missing_percent >= 70:
        return (
            "Drop Column",
            0.78,
            "The missing rate is too high for a reliable default imputation.",
            "Dropping a high-missing column may remove useful signal. Confirm with domain context.",
            "Constant Value",
        )

    if column_type == "Numeric":
        if column["outlier_count"] > 0:
            return (
                "Median",
                0.88,
                "Median is more stable than mean when numeric outliers are present.",
                "Median imputation can shrink variance and should be documented.",
                "Mean",
            )
        if missing_percent <= 10:
            return (
                "Mean",
                0.78,
                "Low missing rate and no detected outliers make mean a reasonable baseline.",
                "Mean can be unstable for skewed distributions.",
                "Median",
            )
        return (
            "Median",
            0.82,
            "Median is a conservative numeric default for moderate missingness.",
            "Check whether missingness is random before applying.",
            "Interpolation",
        )

    if column_type == "Date":
        return (
            "Forward Fill",
            0.76,
            "Date columns often follow row order; forward fill preserves nearby temporal context.",
            "Forward fill assumes row order is meaningful.",
            "Backward Fill",
        )

    if column_type == "Categorical":
        if missing_percent <= 10:
            return (
                "Mode",
                0.8,
                "Mode is suitable for low missing categorical columns.",
                "Mode can overrepresent the dominant class.",
                "Unknown",
            )
        return (
            "Unknown",
            0.82,
            "A dedicated unknown category keeps missingness visible instead of hiding it.",
            "Unknown categories may need encoding before machine learning.",
            "Mode",
        )

    return (
        "Constant Value",
        0.68,
        "Column type is unclear, so a controlled constant keeps the transformation explicit.",
        "Review this column manually before applying a constant.",
        "Skip Column",
    )


def build_dataset_understanding(profile: dict[str, Any]) -> str:
    summary = profile["summary"]
    return (
        f"Dataset has {summary['rows']} rows, {summary['columns']} columns, "
        f"{summary['total_missing']} missing values, and a health score of "
        f"{summary['health_score']}."
    )


def build_cleaning_plan(recommendations: list[dict[str, Any]]) -> list[str]:
    if not recommendations:
        return ["No column-level cleaning actions are required."]

    plan: list[str] = []
    for recommendation in recommendations:
        plan.append(
            f"{recommendation['column']}: {recommendation['recommended_method']} "
            f"({recommendation['problem']})."
        )
    return plan


def build_global_risk_warnings(
    profile: dict[str, Any],
    recommendations: list[dict[str, Any]],
) -> list[str]:
    warnings: list[str] = []
    if any(recommendation["recommended_method"] == "Drop Rows" for recommendation in recommendations):
        warnings.append("Rows may be removed. Review estimated row loss before applying cleaning.")
    if any("target" in recommendation["problem"] for recommendation in recommendations):
        warnings.append("Target columns should not be imputed casually.")
    if any("ID" in recommendation["problem"] or "ID" in recommendation["risk_warning"] for recommendation in recommendations):
        warnings.append("ID columns should usually be skipped.")
    if profile["summary"]["missing_percentage"] >= 25:
        warnings.append("Overall missingness is high; confirm cleaning strategy with domain context.")
    if not warnings:
        warnings.append("No critical global warning detected.")
    return warnings
