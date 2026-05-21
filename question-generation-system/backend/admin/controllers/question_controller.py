"""
admin/controllers/question_controller.py
=========================================
Business logic for admin question management.
Kept separate from route definitions (no FastAPI dependency).
"""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from ...shared.validators.question_validator import (
    validate_bulk_upload,
    validate_correct_option,
    validate_question_fields,
)


# ---------------------------------------------------------------------------
# These imports reference the *original* app models so the standalone module
# can still write to the same database.  In a fully decoupled deployment,
# replace these with local ORM models.
# ---------------------------------------------------------------------------

def _get_question_model():
    """Late-import to decouple from the main app during testing."""
    from app.models.entities import Question  # noqa: WPS433
    return Question


# ---------------------------------------------------------------------------
# Controller functions
# ---------------------------------------------------------------------------

def bulk_create_questions(db: Session, questions: list[Any]) -> dict:
    """
    Persist a list of question dicts or Pydantic models to the database.

    Returns:
        dict with ok, created_count, question_ids
    """
    Question = _get_question_model()

    # Support both Pydantic model instances and raw dicts
    rows = [q.model_dump() if hasattr(q, "model_dump") else dict(q) for q in questions]
    validate_bulk_upload(rows)

    created = []
    for row in rows:
        q = Question(
            prompt=row["prompt"].strip(),
            option_a=row["option_a"].strip(),
            option_b=row["option_b"].strip(),
            option_c=row["option_c"].strip(),
            option_d=row["option_d"].strip(),
            correct_option=validate_correct_option(row["correct_option"]),
            topic=(row.get("topic") or "general").strip() or "general",
        )
        db.add(q)
        created.append(q)

    db.commit()
    for q in created:
        db.refresh(q)

    return {
        "ok": True,
        "created_count": len(created),
        "question_ids": [q.id for q in created],
    }


def create_questions_from_csv_rows(db: Session, rows: list[dict]) -> dict:
    """Create questions from pre-parsed CSV row dicts."""
    if not rows:
        raise ValueError("CSV has no data rows")

    Question = _get_question_model()
    created = []
    for row in rows:
        prompt = (row.get("prompt") or "").strip()
        option_a = (row.get("option_a") or "").strip()
        option_b = (row.get("option_b") or "").strip()
        option_c = (row.get("option_c") or "").strip()
        option_d = (row.get("option_d") or "").strip()
        correct_option = (row.get("correct_option") or "").strip().upper()
        topic = (row.get("topic") or "general").strip() or "general"

        validate_question_fields(prompt, option_a, option_b, option_c, option_d, correct_option)

        q = Question(
            prompt=prompt,
            option_a=option_a,
            option_b=option_b,
            option_c=option_c,
            option_d=option_d,
            correct_option=correct_option,
            topic=topic,
        )
        db.add(q)
        created.append(q)

    db.commit()
    for q in created:
        db.refresh(q)

    return {
        "ok": True,
        "created_count": len(created),
        "question_ids": [q.id for q in created],
    }


def list_all_questions(db: Session) -> list[dict]:
    """Return a summary list of all questions in the bank."""
    Question = _get_question_model()
    questions = db.query(Question).order_by(Question.created_at.desc()).all()
    return [
        {
            "id": q.id,
            "prompt": q.prompt,
            "topic": q.topic,
            "correct_option": q.correct_option,
        }
        for q in questions
    ]
