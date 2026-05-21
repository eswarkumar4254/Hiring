"""
student/routes/exam_routes.py
==============================
Student-facing API routes for exam access and submission.

Route prefix: /api/question-generation/student/exams
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ...shared.schemas.exam import (
    AnswerSaveRequest,
    AnswerSaveResponse,
    AvailableExamOut,
    SessionAnswersOut,
    SessionResponse,
    StartExamRequest,
    StudentDashboardOut,
    SubmitExamResponse,
)
from ...shared.schemas.question import ExamQuestionOut
from ..controllers.exam_controller import (
    get_available_exams,
    get_exam_questions,
    save_student_answer,
    get_session_answers,
    get_student_dashboard,
    start_exam_session,
    submit_exam_session,
)

router = APIRouter(prefix="/exams", tags=["student-exams"])


@router.get("/available", response_model=list[AvailableExamOut])
def list_available_exams(db: Session = Depends()):
    """List all active exams that the authenticated student can access."""
    return get_available_exams(db)


@router.get("/{exam_code}/questions", response_model=list[ExamQuestionOut])
def exam_questions(exam_code: str, db: Session = Depends()):
    """Get the question list for a specific exam (without answers)."""
    try:
        return get_exam_questions(db, exam_code)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.post("/start", response_model=SessionResponse)
async def start_exam(payload: StartExamRequest, db: Session = Depends()):
    """Start an exam session with OTP verification."""
    try:
        return await start_exam_session(db, payload)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/submit/{session_id}", response_model=SubmitExamResponse)
async def submit_exam(session_id: int, db: Session = Depends()):
    """Submit the exam and calculate the final score."""
    try:
        return await submit_exam_session(db, session_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/answer", response_model=AnswerSaveResponse)
def save_answer(payload: AnswerSaveRequest, db: Session = Depends()):
    """Save/update a student answer during the exam."""
    return save_student_answer(db, payload)


@router.get("/answers/{session_id}", response_model=SessionAnswersOut)
def get_answers(session_id: int, db: Session = Depends()):
    """Retrieve saved answers for a session."""
    try:
        return get_session_answers(db, session_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/dashboard", response_model=StudentDashboardOut)
def student_dashboard(db: Session = Depends()):
    """Get the student's exam dashboard (assigned + attempted exams)."""
    return get_student_dashboard(db)
