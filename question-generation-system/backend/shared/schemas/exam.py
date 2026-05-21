"""
schemas/exam.py
===============
Pydantic schemas (DTOs) for Exam-related API contracts —
shared across admin and student modules.
"""

from __future__ import annotations

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Exam creation / management (admin)
# ---------------------------------------------------------------------------

class ExamCreateRequest(BaseModel):
    code: str
    title: str
    question_ids: list[int]
    student_emails: list[str] = Field(default_factory=list)


class ExamCreateResponse(BaseModel):
    exam_code: str
    title: str
    verification_code: str
    question_count: int
    assigned_students: int
    is_public: bool


# ---------------------------------------------------------------------------
# AI auto-generation (admin)
# ---------------------------------------------------------------------------

class AutoGenerateExamRequest(BaseModel):
    topic: str
    difficulty: str = Field(pattern="^(easy|medium|hard)$")
    question_count: int = Field(ge=3, le=50)
    image_question_count: int = Field(default=0, ge=0, le=20)
    diagram_question_count: int = Field(default=0, ge=0, le=20)
    admin_request: str | None = None
    code: str | None = None
    title: str | None = None
    student_emails: list[str] = Field(default_factory=list)


class AutoGenerateExamResponse(ExamCreateResponse):
    topic: str
    difficulty: str
    image_question_count: int
    diagram_question_count: int
    generated_question_ids: list[int]


# ---------------------------------------------------------------------------
# Student-facing exam schemas
# ---------------------------------------------------------------------------

class AvailableExamOut(BaseModel):
    exam_code: str
    title: str
    question_count: int
    is_public: bool

    class Config:
        from_attributes = True


class AssignedExamOut(BaseModel):
    exam_code: str
    title: str
    question_count: int
    has_attempt: bool
    is_public: bool

    class Config:
        from_attributes = True


class AttemptedExamOut(BaseModel):
    session_id: int
    exam_code: str
    title: str
    status: str
    started_at: str
    ended_at: str | None = None
    correct_answers: int
    total_questions: int
    score_percent: float

    class Config:
        from_attributes = True


class StudentDashboardOut(BaseModel):
    assigned_exams: list[AssignedExamOut]
    attempted_exams: list[AttemptedExamOut]


# ---------------------------------------------------------------------------
# Exam session
# ---------------------------------------------------------------------------

class StartExamRequest(BaseModel):
    exam_code: str
    verification_code: str
    live_image_base64: str = ""
    device_fingerprint: str | None = None
    live_id_image_base64: str | None = None


class SessionResponse(BaseModel):
    session_id: int
    status: str
    risk_score: float


class SubmitExamResponse(BaseModel):
    ok: bool
    status: str
    correct_answers: int
    total_questions: int
    score_percent: float


# ---------------------------------------------------------------------------
# Answers
# ---------------------------------------------------------------------------

class AnswerSaveRequest(BaseModel):
    session_id: int
    question_id: int
    selected_option: str = Field(pattern="^[ABCDabcd]$")


class AnswerSaveResponse(BaseModel):
    ok: bool
    answered_count: int


class SessionAnswersOut(BaseModel):
    session_id: int
    answers: dict[int, str]
