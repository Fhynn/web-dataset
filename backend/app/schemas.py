from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class CleaningSelection(BaseModel):
    column: str = Field(..., min_length=1)
    method: str = Field(..., min_length=1)
    constant_value: Any | None = None


class CleaningRequest(BaseModel):
    selections: list[CleaningSelection] = Field(default_factory=list)


class AskDatasetRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=500)
