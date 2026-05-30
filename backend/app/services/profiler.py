from __future__ import annotations

import io
import math
from typing import Any

import numpy as np
import pandas as pd
from pandas.api import types as pd_types

from app.config import PREVIEW_ROWS


class CSVValidationError(ValueError):
    """Raised when an uploaded CSV does not meet V1 validation rules."""


NA_VALUES = ["", " ", "NA", "N/A", "NULL", "null", "None", "none", "NaN", "nan", "?"]
ID_NAME_HINTS = ("id", "uuid", "guid", "code", "key")
TARGET_NAME_HINTS = (
    "target",
    "label",
    "class",
    "churn",
    "outcome",
    "status",
    "result",
    "y",
)


def read_csv_upload(content: bytes) -> pd.DataFrame:
    if not content:
        raise CSVValidationError("CSV file is empty.")

    try:
        dataframe = pd.read_csv(
            io.BytesIO(content),
            keep_default_na=True,
            na_values=NA_VALUES,
            skip_blank_lines=True,
        )
    except UnicodeDecodeError as exc:
        raise CSVValidationError("CSV must be UTF-8 encoded.") from exc
    except pd.errors.EmptyDataError as exc:
        raise CSVValidationError("CSV file is empty or has no columns.") from exc
    except pd.errors.ParserError as exc:
        raise CSVValidationError("CSV could not be parsed. Check delimiters and row structure.") from exc

    validate_dataframe(dataframe)
    return dataframe


def validate_dataframe(dataframe: pd.DataFrame) -> None:
    if dataframe.shape[1] == 0:
        raise CSVValidationError("CSV must include at least one column.")

    if dataframe.shape[0] == 0:
        raise CSVValidationError("CSV must include at least one data row.")

    columns = [str(column).strip() for column in dataframe.columns]
    if not any(columns):
        raise CSVValidationError("CSV must include a header row.")

    unnamed_columns = [column for column in columns if column.startswith("Unnamed:") or column == ""]
    if len(unnamed_columns) == len(columns):
        raise CSVValidationError("CSV must include a usable header row.")

    duplicated = pd.Index(columns).duplicated().any()
    if duplicated:
        raise CSVValidationError("CSV headers must be unique.")


def profile_dataset(dataframe: pd.DataFrame, filename: str | None = None) -> dict[str, Any]:
    row_count = int(len(dataframe))
    column_count = int(dataframe.shape[1])
    total_cells = max(row_count * column_count, 1)
    total_missing = int(dataframe.isna().sum().sum())
    missing_percentage = round((total_missing / total_cells) * 100, 2)
    duplicate_rows = int(dataframe.duplicated().sum())

    column_profiles = [
        profile_column(dataframe[column], str(column), row_count) for column in dataframe.columns
    ]
    missing_columns = [column for column in column_profiles if column["missing_count"] > 0]
    risky_columns = [
        column
        for column in column_profiles
        if column["risk_level"] in {"High", "Critical"}
    ]
    health_score = calculate_health_score(
        row_count=row_count,
        column_count=column_count,
        total_missing=total_missing,
        duplicate_rows=duplicate_rows,
        risky_column_count=len(risky_columns),
    )

    return {
        "filename": filename,
        "summary": {
            "rows": row_count,
            "columns": column_count,
            "total_missing": total_missing,
            "missing_percentage": missing_percentage,
            "duplicate_rows": duplicate_rows,
            "columns_with_missing": len(missing_columns),
            "high_risk_columns": len(risky_columns),
            "health_score": health_score,
        },
        "columns": column_profiles,
        "missing_chart": build_missing_chart(column_profiles),
        "numeric_statistics": [
            build_numeric_stat_row(column)
            for column in column_profiles
            if column["detected_type"] == "Numeric"
        ],
        "issues": build_issue_list(column_profiles, duplicate_rows, row_count),
        "preview": build_preview(dataframe),
    }


def profile_column(series: pd.Series, column_name: str, row_count: int) -> dict[str, Any]:
    missing_count = int(series.isna().sum())
    missing_percent = round((missing_count / max(row_count, 1)) * 100, 2)
    unique_values = int(series.nunique(dropna=True))
    detected_type = detect_column_type(series)
    numeric_stats = build_numeric_stats(series) if detected_type == "Numeric" else None
    outlier_count = numeric_stats["outlier_count"] if numeric_stats else 0
    possible_id = detect_possible_id(column_name, series, row_count, unique_values, missing_count)
    possible_target = detect_possible_target(column_name, series, unique_values, row_count)
    notes = build_column_notes(
        detected_type=detected_type,
        missing_percent=missing_percent,
        outlier_count=outlier_count,
        possible_id=possible_id,
        possible_target=possible_target,
        unique_values=unique_values,
        row_count=row_count,
    )
    risk_level = calculate_column_risk(
        missing_percent=missing_percent,
        outlier_count=outlier_count,
        possible_id=possible_id,
        possible_target=possible_target,
        unique_values=unique_values,
        row_count=row_count,
    )

    return {
        "name": column_name,
        "detected_type": detected_type,
        "missing_count": missing_count,
        "missing_percent": missing_percent,
        "unique_values": unique_values,
        "risk_level": risk_level,
        "notes": notes,
        "possible_id": possible_id,
        "possible_target": possible_target,
        "outlier_count": outlier_count,
        "sample_values": sample_values(series),
        "top_values": top_values(series) if detected_type == "Categorical" else [],
        "numeric_stats": numeric_stats,
    }


def detect_column_type(series: pd.Series) -> str:
    non_null = series.dropna()
    if non_null.empty:
        return "Unknown"

    if pd_types.is_bool_dtype(series):
        return "Categorical"

    if pd_types.is_numeric_dtype(series):
        return "Numeric"

    if pd_types.is_datetime64_any_dtype(series):
        return "Date"

    string_sample = non_null.astype(str).head(100)
    date_like_ratio = string_sample.str.contains(r"[-/:]", regex=True).mean()
    if date_like_ratio < 0.6:
        return "Categorical"

    parsed_dates = pd.to_datetime(string_sample, errors="coerce")
    if len(parsed_dates) > 0 and parsed_dates.notna().mean() >= 0.8:
        return "Date"

    return "Categorical"


def detect_possible_id(
    column_name: str,
    series: pd.Series,
    row_count: int,
    unique_values: int,
    missing_count: int,
) -> bool:
    lower_name = column_name.lower().strip()
    name_has_id_hint = any(hint == lower_name or lower_name.endswith(f"_{hint}") for hint in ID_NAME_HINTS)
    unique_ratio = unique_values / max(row_count, 1)
    return bool((name_has_id_hint or unique_ratio >= 0.98) and missing_count == 0 and row_count >= 5)


def detect_possible_target(column_name: str, series: pd.Series, unique_values: int, row_count: int) -> bool:
    lower_name = column_name.lower().strip()
    name_has_target_hint = lower_name in TARGET_NAME_HINTS or any(
        lower_name.endswith(f"_{hint}") for hint in TARGET_NAME_HINTS
    )
    return bool(name_has_target_hint)


def build_numeric_stats(series: pd.Series) -> dict[str, Any]:
    numeric = pd.to_numeric(series, errors="coerce").dropna()
    if numeric.empty:
        return {
            "mean": None,
            "median": None,
            "min": None,
            "max": None,
            "outlier_count": 0,
        }

    q1 = numeric.quantile(0.25)
    q3 = numeric.quantile(0.75)
    iqr = q3 - q1
    if iqr == 0:
        outlier_count = 0
    else:
        lower_bound = q1 - (1.5 * iqr)
        upper_bound = q3 + (1.5 * iqr)
        outlier_count = int(((numeric < lower_bound) | (numeric > upper_bound)).sum())

    return {
        "mean": safe_number(numeric.mean()),
        "median": safe_number(numeric.median()),
        "min": safe_number(numeric.min()),
        "max": safe_number(numeric.max()),
        "outlier_count": outlier_count,
    }


def build_numeric_stat_row(column: dict[str, Any]) -> dict[str, Any]:
    stats = column["numeric_stats"] or {}
    return {
        "column": column["name"],
        "mean": stats.get("mean"),
        "median": stats.get("median"),
        "min": stats.get("min"),
        "max": stats.get("max"),
        "outlier_count": stats.get("outlier_count", 0),
        "missing_count": column["missing_count"],
        "risk_level": column["risk_level"],
    }


def calculate_column_risk(
    *,
    missing_percent: float,
    outlier_count: int,
    possible_id: bool,
    possible_target: bool,
    unique_values: int,
    row_count: int,
) -> str:
    if possible_target and missing_percent > 0:
        return "Critical"
    if missing_percent >= 60:
        return "Critical"
    if possible_id and missing_percent > 0:
        return "Critical"
    if missing_percent >= 30:
        return "High"
    if outlier_count > 0 or missing_percent >= 10:
        return "Medium"
    if row_count > 0 and unique_values / max(row_count, 1) > 0.8 and not possible_id:
        return "Medium"
    return "Low"


def calculate_health_score(
    *,
    row_count: int,
    column_count: int,
    total_missing: int,
    duplicate_rows: int,
    risky_column_count: int,
) -> int:
    total_cells = max(row_count * column_count, 1)
    missing_penalty = (total_missing / total_cells) * 45
    duplicate_penalty = (duplicate_rows / max(row_count, 1)) * 20
    risk_penalty = min(25, risky_column_count * 4)
    return int(max(0, min(100, round(100 - missing_penalty - duplicate_penalty - risk_penalty))))


def build_column_notes(
    *,
    detected_type: str,
    missing_percent: float,
    outlier_count: int,
    possible_id: bool,
    possible_target: bool,
    unique_values: int,
    row_count: int,
) -> list[str]:
    notes: list[str] = []
    if missing_percent > 0:
        notes.append(f"{missing_percent}% missing")
    if missing_percent >= 60:
        notes.append("Missing rate is very high")
    if possible_id:
        notes.append("Likely ID column")
    if possible_target:
        notes.append("Possible target column")
    if detected_type == "Numeric" and outlier_count > 0:
        notes.append(f"{outlier_count} possible outliers")
    if detected_type == "Categorical" and row_count > 0 and unique_values / max(row_count, 1) > 0.5:
        notes.append("High cardinality categorical column")
    if not notes:
        notes.append("No major issue detected")
    return notes


def build_issue_list(
    column_profiles: list[dict[str, Any]],
    duplicate_rows: int,
    row_count: int,
) -> list[dict[str, Any]]:
    issues: list[dict[str, Any]] = []
    for column in column_profiles:
        if column["missing_count"] > 0:
            issues.append(
                {
                    "severity": column["risk_level"],
                    "column": column["name"],
                    "message": f"{column['missing_count']} missing values ({column['missing_percent']}%).",
                }
            )
        if column["outlier_count"] > 0:
            issues.append(
                {
                    "severity": "Medium",
                    "column": column["name"],
                    "message": f"{column['outlier_count']} possible numeric outliers.",
                }
            )
        if column["possible_id"]:
            issues.append(
                {
                    "severity": "Low",
                    "column": column["name"],
                    "message": "Likely ID column. Imputation should be skipped.",
                }
            )
        if column["possible_target"]:
            issues.append(
                {
                    "severity": "High" if column["missing_count"] > 0 else "Medium",
                    "column": column["name"],
                    "message": "Possible target column. Avoid unsafe label imputation.",
                }
            )

    if duplicate_rows > 0:
        duplicate_percent = round((duplicate_rows / max(row_count, 1)) * 100, 2)
        issues.append(
            {
                "severity": "Medium",
                "column": None,
                "message": f"{duplicate_rows} duplicate rows detected ({duplicate_percent}%).",
            }
        )
    return issues


def build_missing_chart(column_profiles: list[dict[str, Any]]) -> list[dict[str, Any]]:
    rows = [
        {
            "column": column["name"],
            "missing_count": column["missing_count"],
            "missing_percent": column["missing_percent"],
        }
        for column in column_profiles
        if column["missing_count"] > 0
    ]
    return sorted(rows, key=lambda row: row["missing_count"], reverse=True)


def build_preview(dataframe: pd.DataFrame, limit: int = PREVIEW_ROWS) -> dict[str, Any]:
    limited = dataframe.head(limit)
    return {
        "columns": [str(column) for column in dataframe.columns],
        "rows": [
            {str(column): safe_value(value) for column, value in row.items()}
            for row in limited.to_dict(orient="records")
        ],
        "row_count": int(len(limited)),
    }


def sample_values(series: pd.Series, limit: int = 5) -> list[Any]:
    values = series.dropna().head(limit).tolist()
    return [safe_value(value) for value in values]


def top_values(series: pd.Series, limit: int = 5) -> list[dict[str, Any]]:
    counts = series.dropna().astype(str).value_counts().head(limit)
    return [{"value": safe_value(index), "count": int(count)} for index, count in counts.items()]


def safe_number(value: Any) -> float | int | None:
    if value is None or pd.isna(value):
        return None
    number = float(value)
    if not math.isfinite(number):
        return None
    rounded = round(number, 4)
    return int(rounded) if rounded.is_integer() else rounded


def safe_value(value: Any) -> Any:
    if value is None:
        return None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass

    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        number = float(value)
        return number if math.isfinite(number) else None
    if isinstance(value, (np.bool_,)):
        return bool(value)
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    return value
