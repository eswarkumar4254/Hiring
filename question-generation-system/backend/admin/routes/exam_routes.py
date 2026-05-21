"""
admin/routes/exam_routes.py
============================
Admin API routes for exam management and AI auto-generation.

Route prefix: /api/question-generation/admin/exams
"""

from __future__ import annotations

import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ...shared.schemas.exam import (
    AutoGenerateExamRequest,
    AutoGenerateExamResponse,
    ExamCreateRequest,
    ExamCreateResponse,
)
from ..controllers.exam_controller import (
    create_exam_from_questions,
    auto_generate_and_create_exam,
    list_all_exams,
    terminate_exam_by_code,
)

router = APIRouter(prefix="/exams", tags=["admin-exams"])


@router.post("/", response_model=ExamCreateResponse)
def create_exam(payload: ExamCreateRequest, db: Session = Depends()):
    """Create a new exam from an existing set of question IDs."""
    try:
        return create_exam_from_questions(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/auto-generate", response_model=AutoGenerateExamResponse)
async def auto_generate_exam(payload: AutoGenerateExamRequest, db: Session = Depends()):
    """Use AI to generate questions and create an exam in one step."""
    try:
        return await auto_generate_and_create_exam(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/")
def list_exams(db: Session = Depends()):
    """List all exams with metadata."""
    return list_all_exams(db)


@router.post("/{exam_code}/terminate")
def terminate_exam(exam_code: str, db: Session = Depends()):
    """Deactivate an exam and terminate any active sessions."""
    try:
        return terminate_exam_by_code(db, exam_code)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
