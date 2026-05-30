from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

import pandas as pd

from app.services.profiler import build_preview, profile_dataset, safe_value
from app.services.recommender import METHODS


METHOD_ALIASES = {
    "Skip": "Skip Column",
}

ALLOWED_BY_TYPE = {
    "Numeric": {
        "Mean",
        "Median",
        "Constant Value",
        "Forward Fill",
        "Backward Fill",
        "Interpolation",
        "Drop Rows",
        "Drop Column",
        "Skip Column",
    },
    "Categorical": {
        "Mode",
        "Unknown",
        "Constant Value",
        "Drop Rows",
        "Drop Column",
        "Skip Column",
    },
    "Date": {
        "Forward Fill",
        "Backward Fill",
        "Interpolation",
        "Drop Rows",
        "Drop Column",
        "Skip Column",
    },
    "Unknown": {
        "Constant Value",
        "Drop Rows",
        "Drop Column",
        "Skip Column",
    },
}


class CleaningError(ValueError):
    """Raised when a cleaning request cannot be applied safely."""


def apply_cleaning(
    dataframe: pd.DataFrame,
    profile: dict[str, Any],
    selections: list[dict[str, Any]],
    filename: str | None = None,
) -> tuple[pd.DataFrame, dict[str, Any]]:
    working = dataframe.copy(deep=True)
    columns_by_name = {column["name"]: column for column in profile["columns"]}
    logs: list[dict[str, Any]] = []

    for selection in selections:
        column = str(selection.get("column", "")).strip()
        method = normalize_method(str(selection.get("method", "")).strip())
        constant_value = selection.get("constant_value")

        if not column or column not in columns_by_name:
            raise CleaningError(f"Unknown column selected: {column}")
        if column not in working.columns and method != "Drop Column":
            logs.append(
                {
                    "column": column,
                    "method": method,
                    "status": "skipped",
                    "message": "Column was already removed by an earlier cleaning step.",
                }
            )
            continue
        if method not in METHODS:
            raise CleaningError(f"Unsupported cleaning method: {method}")

        column_profile = columns_by_name[column]
        validate_method_for_column(method, column_profile)
        log = apply_column_method(working, column, column_profile, method, constant_value)
        working = log.pop("_dataframe")
        logs.append(log)

    cleaned_profile = profile_dataset(working, filename=filename)
    result = build_cleaning_result(profile, cleaned_profile, logs, working)
    return working, result


def normalize_method(method: str) -> str:
    return METHOD_ALIASES.get(method, method)


def validate_method_for_column(method: str, column_profile: dict[str, Any]) -> None:
    allowed = ALLOWED_BY_TYPE.get(column_profile["detected_type"], ALLOWED_BY_TYPE["Unknown"])

    if column_profile["possible_id"] and method not in {"Skip Column", "Drop Column"}:
        raise CleaningError(f"{column_profile['name']} looks like an ID column and only allows skip/drop.")

    if column_profile["possible_target"] and method not in {"Drop Rows", "Drop Column", "Skip Column"}:
        raise CleaningError(
            f"{column_profile['name']} looks like a target column and should not be imputed."
        )

    if method not in allowed:
        raise CleaningError(
            f"{method} is not allowed for {column_profile['detected_type']} column {column_profile['name']}."
        )


def apply_column_method(
    dataframe: pd.DataFrame,
    column: str,
    column_profile: dict[str, Any],
    method: str,
    constant_value: Any,
) -> dict[str, Any]:
    before_rows = int(len(dataframe))
    before_columns = int(dataframe.shape[1])
    missing_before = int(dataframe[column].isna().sum()) if column in dataframe.columns else 0

    if method == "Skip Column":
        return build_log(dataframe, column, method, "skipped", "No change applied.", missing_before)

    if method == "Drop Column":
        next_dataframe = dataframe.drop(columns=[column]) if column in dataframe.columns else dataframe
        return build_log(
            next_dataframe,
            column,
            method,
            "applied",
            "Column removed.",
            missing_before,
            columns_removed=before_columns - int(next_dataframe.shape[1]),
        )

    if method == "Drop Rows":
        next_dataframe = dataframe[dataframe[column].notna()].reset_index(drop=True)
        return build_log(
            next_dataframe,
            column,
            method,
            "applied",
            "Rows with missing values removed.",
            missing_before,
            rows_removed=before_rows - int(len(next_dataframe)),
        )

    next_dataframe = dataframe.copy()
    fill_value = resolve_fill_value(next_dataframe[column], column_profile, method, constant_value)
    if method == "Interpolation":
        next_dataframe[column] = interpolate_column(next_dataframe[column], column_profile)
    elif method == "Forward Fill":
        next_dataframe[column] = next_dataframe[column].ffill().bfill()
    elif method == "Backward Fill":
        next_dataframe[column] = next_dataframe[column].bfill().ffill()
    else:
        next_dataframe[column] = next_dataframe[column].fillna(fill_value)

    missing_after = int(next_dataframe[column].isna().sum())
    cells_filled = max(0, missing_before - missing_after)
    return build_log(
        next_dataframe,
        column,
        method,
        "applied",
        f"{cells_filled} missing cells filled.",
        missing_before,
        cells_filled=cells_filled,
        unresolved_missing=missing_after,
        fill_value=safe_value(fill_value),
    )


def resolve_fill_value(
    series: pd.Series,
    column_profile: dict[str, Any],
    method: str,
    constant_value: Any,
) -> Any:
    if method == "Mean":
        return pd.to_numeric(series, errors="coerce").mean()
    if method == "Median":
        return pd.to_numeric(series, errors="coerce").median()
    if method == "Mode":
        modes = series.dropna().mode()
        return modes.iloc[0] if not modes.empty else "Unknown"
    if method == "Unknown":
        return "Unknown"
    if method == "Constant Value":
        if constant_value is None or str(constant_value) == "":
            raise CleaningError(f"Constant Value for {column_profile['name']} cannot be empty.")
        if column_profile["detected_type"] == "Numeric":
            try:
                return float(constant_value)
            except (TypeError, ValueError) as exc:
                raise CleaningError(
                    f"Constant Value for numeric column {column_profile['name']} must be a number."
                ) from exc
        return constant_value
    return None


def interpolate_column(series: pd.Series, column_profile: dict[str, Any]) -> pd.Series:
    if column_profile["detected_type"] == "Numeric":
        return pd.to_numeric(series, errors="coerce").interpolate(limit_direction="both")

    parsed = pd.to_datetime(series, errors="coerce")
    numeric_dates = parsed.astype("int64").where(parsed.notna())
    interpolated = numeric_dates.interpolate(limit_direction="both")
    return pd.to_datetime(interpolated).dt.strftime("%Y-%m-%d")


def build_log(
    dataframe: pd.DataFrame,
    column: str,
    method: str,
    status: str,
    message: str,
    missing_before: int,
    *,
    cells_filled: int = 0,
    rows_removed: int = 0,
    columns_removed: int = 0,
    unresolved_missing: int = 0,
    fill_value: Any = None,
) -> dict[str, Any]:
    return {
        "_dataframe": dataframe,
        "column": column,
        "method": method,
        "status": status,
        "message": message,
        "missing_before": missing_before,
        "cells_filled": cells_filled,
        "rows_removed": rows_removed,
        "columns_removed": columns_removed,
        "unresolved_missing": unresolved_missing,
        "fill_value": fill_value,
    }


def build_cleaning_result(
    before_profile: dict[str, Any],
    after_profile: dict[str, Any],
    logs: list[dict[str, Any]],
    cleaned_dataframe: pd.DataFrame,
) -> dict[str, Any]:
    before_summary = before_profile["summary"]
    after_summary = after_profile["summary"]
    timestamp = datetime.now(timezone.utc).isoformat()

    result = {
        "status": "completed",
        "timestamp": timestamp,
        "before_after_metrics": {
            "missing_values": {
                "before": before_summary["total_missing"],
                "after": after_summary["total_missing"],
            },
            "columns_with_issues": {
                "before": before_summary["columns_with_missing"],
                "after": after_summary["columns_with_missing"],
            },
            "duplicate_rows": {
                "before": before_summary["duplicate_rows"],
                "after": after_summary["duplicate_rows"],
            },
            "rows": {"before": before_summary["rows"], "after": after_summary["rows"]},
            "columns": {"before": before_summary["columns"], "after": after_summary["columns"]},
            "health_score": {
                "before": before_summary["health_score"],
                "after": after_summary["health_score"],
            },
        },
        "totals": {
            "cells_filled": sum(int(log.get("cells_filled", 0)) for log in logs),
            "rows_removed": sum(int(log.get("rows_removed", 0)) for log in logs),
            "columns_removed": sum(int(log.get("columns_removed", 0)) for log in logs),
            "steps_applied": len([log for log in logs if log.get("status") == "applied"]),
        },
        "cleaning_log": logs,
        "cleaned_preview": build_preview(cleaned_dataframe),
        "downloads": {
            "cleaned_csv": "cleaned_dataset.csv",
            "cleaning_report": "cleaning_report.txt",
            "cleaning_report_pdf": "cleaning_report.pdf",
            "cleaning_log": "cleaning_log.json",
        },
    }
    result["cleaning_report"] = build_report_text(result)
    return result


def build_report_text(result: dict[str, Any]) -> str:
    metrics = result["before_after_metrics"]
    lines = [
        "CleanSet AI Cleaning Report",
        f"Timestamp: {result['timestamp']}",
        "",
        "Before / After",
        f"- Missing Values: {metrics['missing_values']['before']} -> {metrics['missing_values']['after']}",
        f"- Rows: {metrics['rows']['before']} -> {metrics['rows']['after']}",
        f"- Columns: {metrics['columns']['before']} -> {metrics['columns']['after']}",
        f"- Duplicate Rows: {metrics['duplicate_rows']['before']} -> {metrics['duplicate_rows']['after']}",
        f"- Health Score: {metrics['health_score']['before']} -> {metrics['health_score']['after']}",
        "",
        "Cleaning Log",
    ]
    for log in result["cleaning_log"]:
        lines.append(
            f"- {log['column']}: {log['method']} | {log['status']} | {log['message']}"
        )
    return "\n".join(lines)


def cleaning_log_json(result: dict[str, Any]) -> str:
    return json.dumps(result["cleaning_log"], indent=2, default=str)


def build_report_pdf(report_text: str) -> bytes:
    lines = report_text.splitlines()[:48]
    content_lines = ["BT", "/F1 11 Tf", "50 760 Td", "14 TL"]
    for line in lines:
        content_lines.append(f"({escape_pdf_text(line)}) Tj")
        content_lines.append("T*")
    content_lines.append("ET")
    stream = "\n".join(content_lines).encode("latin-1", errors="replace")

    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        (
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"
        ),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(stream)).encode("ascii") + b" >>\nstream\n" + stream + b"\nendstream",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, body in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{index} 0 obj\n".encode("ascii"))
        pdf.extend(body)
        pdf.extend(b"\nendobj\n")

    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF\n"
        ).encode("ascii")
    )
    return bytes(pdf)


def escape_pdf_text(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
