"""
admin/controllers/exam_controller.py
=====================================
Business logic for admin exam management and AI generation.
"""

from __future__ import annotations

import secrets
from datetime import datetime

from sqlalchemy.orm import Session

from ...shared.schemas.exam import (
    AutoGenerateExamRequest,
    ExamCreateRequest,
)
from ...shared.validators.question_validator import validate_exam_code
from .question_controller import bulk_create_questions


def _get_models():
    from app.models.entities import Exam, ExamEnrollment, ExamQuestion, ExamSession, Question  # noqa: WPS433
    return Exam, ExamEnrollment, ExamQuestion, ExamSession, Question


def _get_security():
    from app.core.security import hash_password  # noqa: WPS433
    return hash_password


def _get_settings():
    from app.core.config import settings  # noqa: WPS433
    return settings


# ---------------------------------------------------------------------------
# Exam creation
# ---------------------------------------------------------------------------

def create_exam_from_questions(db: Session, payload: ExamCreateRequest) -> dict:
    Exam, ExamEnrollment, ExamQuestion, _, Question = _get_models()
    hash_password = _get_security()

    code = validate_exam_code(payload.code)

    if db.query(Exam).filter(Exam.code == code).first():
        raise ValueError("Exam code already exists")

    question_ids = sorted(set(payload.question_ids))
    if not question_ids:
        raise ValueError("At least one question must be selected")

    questions = db.query(Question).filter(Question.id.in_(question_ids)).all()
    found_ids = {q.id for q in questions}
    missing = [qid for qid in question_ids if qid not in found_ids]
    if missing:
        raise ValueError(f"Question IDs not found: {missing}")

    normalized_emails = sorted(
        {e.strip().lower() for e in payload.student_emails if e and e.strip()}
    )

    verification_code = f"{secrets.randbelow(900000) + 100000}"
    exam = Exam(
        code=code,
        title=payload.title.strip(),
        otp_hash=hash_password(verification_code),
        otp_plain=verification_code,
        is_active=True,
    )
    db.add(exam)
    db.flush()

    for qid in question_ids:
        db.add(ExamQuestion(exam_id=exam.id, question_id=qid))
    for email in normalized_emails:
        db.add(ExamEnrollment(exam_id=exam.id, student_email=email))

    db.commit()

    return {
        "exam_code": exam.code,
        "title": exam.title,
        "verification_code": verification_code,
        "question_count": len(question_ids),
        "assigned_students": len(normalized_emails),
        "is_public": len(normalized_emails) == 0,
    }


# ---------------------------------------------------------------------------
# Auto-generate exam
# ---------------------------------------------------------------------------

async def auto_generate_and_create_exam(db: Session, payload: AutoGenerateExamRequest) -> dict:
    from ...ai.ai_question_agent import generate_questions_with_ai_agent  # noqa: WPS433

    Exam, ExamEnrollment, ExamQuestion, _, Question = _get_models()
    hash_password = _get_security()
    settings = _get_settings()

    topic = payload.topic.strip()
    if not topic:
        raise ValueError("Topic is required")

    normalized_emails = sorted(
        {e.strip().lower() for e in payload.student_emails if e and e.strip()}
    )

    existing_prompt_keys = {
        " ".join((p or "").strip().lower().split())
        for (p,) in db.query(Question.prompt).all()
    }

    selected_questions = await generate_questions_with_ai_agent(
        topic=topic,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        image_question_count=payload.image_question_count,
        diagram_question_count=payload.diagram_question_count,
        admin_request=payload.admin_request,
        existing_prompt_keys=existing_prompt_keys,
        groq_api_key=settings.groq_api_key,
        groq_api_keys=settings.groq_api_keys,
        groq_model=settings.groq_model,
    )

    created_questions = []
    for q in selected_questions[: payload.question_count]:
        question = Question(
            prompt=q["prompt"].strip(),
            option_a=q["option_a"].strip(),
            option_b=q["option_b"].strip(),
            option_c=q["option_c"].strip(),
            option_d=q["option_d"].strip(),
            correct_option=q["correct_option"].upper(),
            topic=q["topic"].strip() or topic.lower(),
        )
        db.add(question)
        created_questions.append(question)

    code_candidate = (payload.code or "").strip().upper()
    code = code_candidate if code_candidate else (
        f"{topic[:6].upper()}-{payload.difficulty[:1].upper()}{secrets.randbelow(900) + 100}"
    )

    if db.query(Exam).filter(Exam.code == code).first():
        raise ValueError("Exam code already exists")

    title = (payload.title or "").strip() or f"{topic.title()} {payload.difficulty.title()} Assessment"
    verification_code = f"{secrets.randbelow(900000) + 100000}"

    exam = Exam(
        code=code,
        title=title,
        otp_hash=hash_password(verification_code),
        otp_plain=verification_code,
        is_active=True,
    )
    db.add(exam)
    db.flush()

    question_ids = []
    image_count = 0
    diagram_count = 0
    for question in created_questions:
        db.flush()
        question_ids.append(question.id)
        if "[[IMAGE_URL]]" in question.prompt:
            image_count += 1
        if "[[DIAGRAM_MERMAID]]" in question.prompt:
            diagram_count += 1
        db.add(ExamQuestion(exam_id=exam.id, question_id=question.id))

    for email in normalized_emails:
        db.add(ExamEnrollment(exam_id=exam.id, student_email=email))

    db.commit()

    return {
        "exam_code": exam.code,
        "title": exam.title,
        "verification_code": verification_code,
        "question_count": len(question_ids),
        "assigned_students": len(normalized_emails),
        "is_public": len(normalized_emails) == 0,
        "topic": topic,
        "difficulty": payload.difficulty,
        "image_question_count": image_count,
        "diagram_question_count": diagram_count,
        "generated_question_ids": question_ids,
    }


# ---------------------------------------------------------------------------
# Exam listing & termination
# ---------------------------------------------------------------------------

def list_all_exams(db: Session) -> list[dict]:
    Exam, _, _, _, _ = _get_models()
    exams = db.query(Exam).order_by(Exam.created_at.desc()).all()
    return [
        {
            "exam_code": exam.code,
            "title": exam.title,
            "verification_code": exam.otp_plain or "",
            "is_active": exam.is_active,
            "is_public": len(exam.enrollments) == 0,
            "question_count": len(exam.question_links),
            "assigned_students": len(exam.enrollments),
            "created_at": exam.created_at,
        }
        for exam in exams
    ]


def terminate_exam_by_code(db: Session, exam_code: str) -> dict:
    Exam, _, _, ExamSession, _ = _get_models()
    code = exam_code.strip().upper()
    exam = db.query(Exam).filter(Exam.code == code).first()
    if not exam:
        raise LookupError(f"Exam '{code}' not found")

    if not exam.is_active:
        return {"ok": True, "exam_code": exam.code, "is_active": False, "terminated_sessions": 0}

    exam.is_active = False
    active_sessions = (
        db.query(ExamSession)
        .filter(ExamSession.exam_code == exam.code, ExamSession.status.in_(["active", "paused"]))
        .all()
    )
    for session in active_sessions:
        session.status = "terminated"
        session.ended_at = datetime.utcnow()

    db.commit()
    return {
        "ok": True,
        "exam_code": exam.code,
        "is_active": False,
        "terminated_sessions": len(active_sessions),
    }
