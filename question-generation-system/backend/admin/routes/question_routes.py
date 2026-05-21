"""
admin/routes/question_routes.py
================================
Admin API routes for question management in the question-generation-system.

Route prefix: /api/question-generation/admin
"""

from __future__ import annotations

import csv
from io import StringIO

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ...shared.schemas.question import (
    BulkQuestionUploadRequest,
    BulkQuestionUploadResponse,
    QuestionOut,
)
from ..controllers.question_controller import (
    bulk_create_questions,
    create_questions_from_csv_rows,
    list_all_questions,
)

router = APIRouter(prefix="/questions", tags=["admin-questions"])


@router.post("/bulk", response_model=BulkQuestionUploadResponse)
def upload_questions_bulk(payload: BulkQuestionUploadRequest, db: Session = Depends()):
    """Bulk-upload questions to the question bank."""
    try:
        result = bulk_create_questions(db, payload.questions)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/upload-csv", response_model=BulkQuestionUploadResponse)
async def upload_questions_csv(file: UploadFile = File(...), db: Session = Depends()):
    """Upload questions from a CSV file."""
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file")

    content = (await file.read()).decode("utf-8-sig")
    reader = csv.DictReader(StringIO(content))
    required_columns = {"prompt", "option_a", "option_b", "option_c", "option_d", "correct_option"}

    if not reader.fieldnames or not required_columns.issubset({n.strip() for n in reader.fieldnames}):
        raise HTTPException(
            status_code=400,
            detail="CSV must include: prompt, option_a, option_b, option_c, option_d, correct_option",
        )

    rows = list(reader)
    if not rows:
        raise HTTPException(status_code=400, detail="CSV has no data rows")

    try:
        result = create_questions_from_csv_rows(db, rows)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/upload-pdf", response_model=BulkQuestionUploadResponse)
async def upload_questions_pdf(file: UploadFile = File(...), db: Session = Depends()):
    """Extract MCQs from a PDF and upload to the question bank."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a .pdf file")
    try:
        import pypdf
        from ...ai.groq_service import extract_mcq_from_pdf_text
        from ...config.settings import get_settings

        settings = get_settings()
        reader = pypdf.PdfReader(file.file)
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        if not text.strip():
            raise HTTPException(status_code=400, detail="No text could be extracted from this PDF.")

        ai_questions = await extract_mcq_from_pdf_text(
            text,
            groq_api_key=settings.groq_api_key,
            groq_api_keys=settings.groq_api_keys,
            groq_model=settings.groq_model,
        )
        if not ai_questions:
            raise HTTPException(status_code=400, detail="Could not parse valid MCQs from the PDF.")

        result = bulk_create_questions(db, ai_questions)
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"PDF ingestion error: {exc}") from exc


@router.get("/", response_model=list[QuestionOut])
def list_questions(db: Session = Depends()):
    """List all questions in the bank."""
    return list_all_questions(db)
