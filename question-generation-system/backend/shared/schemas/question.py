"""
schemas/question.py
===================
Pydantic schemas (DTOs) for Question-related API contracts.
"""

from __future__ import annotations

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Question creation
# ---------------------------------------------------------------------------

class QuestionCreate(BaseModel):
    prompt: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str = Field(pattern="^[ABCDabcd]$")
    topic: str = "general"
    sub_topic: str = "general"


class BulkQuestionUploadRequest(BaseModel):
    questions: list[QuestionCreate]


class BulkQuestionUploadResponse(BaseModel):
    ok: bool
    created_count: int
    question_ids: list[int]


# ---------------------------------------------------------------------------
# Question read
# ---------------------------------------------------------------------------

class QuestionOut(BaseModel):
    id: int
    prompt: str
    topic: str
    correct_option: str

    class Config:
        from_attributes = True


class ExamQuestionOut(BaseModel):
    """Student-facing question — options exposed, correct answer hidden."""
    id: int
    prompt: str
    options: list[str]

    class Config:
        from_attributes = True
