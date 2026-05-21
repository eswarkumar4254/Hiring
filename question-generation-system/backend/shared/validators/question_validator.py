"""
validators/question_validator.py
================================
Input validation logic for question and exam payloads.
Shared across admin and student modules.
"""

from __future__ import annotations

from ..constants.question_constants import (
    DIFFICULTY_LEVELS,
    OPTION_KEYS,
    MAX_QUESTION_COUNT,
    MIN_QUESTION_COUNT,
    MAX_IMAGE_QUESTIONS,
    MAX_DIAGRAM_QUESTIONS,
)


# ---------------------------------------------------------------------------
# Question-level validators
# ---------------------------------------------------------------------------

def validate_correct_option(correct_option: str) -> str:
    """Normalize and validate a correct_option value. Returns uppercase letter."""
    normalized = (correct_option or "").strip().upper()
    if normalized not in set(OPTION_KEYS):
        raise ValueError(f"correct_option must be one of A/B/C/D, got: '{correct_option}'")
    return normalized


def validate_question_fields(
    prompt: str,
    option_a: str,
    option_b: str,
    option_c: str,
    option_d: str,
    correct_option: str,
) -> None:
    """Raise ValueError if any required question field is empty or invalid."""
    if not (prompt or "").strip():
        raise ValueError("Question prompt cannot be empty")
    for label, val in [("option_a", option_a), ("option_b", option_b), ("option_c", option_c), ("option_d", option_d)]:
        if not (val or "").strip():
            raise ValueError(f"{label} cannot be empty")
    validate_correct_option(correct_option)


def validate_bulk_upload(questions: list) -> None:
    """Validate a list of question dicts (pre-DB insertion)."""
    if not questions:
        raise ValueError("At least one question is required")
    for idx, q in enumerate(questions):
        try:
            validate_question_fields(
                q.get("prompt", ""),
                q.get("option_a", ""),
                q.get("option_b", ""),
                q.get("option_c", ""),
                q.get("option_d", ""),
                q.get("correct_option", ""),
            )
        except ValueError as exc:
            raise ValueError(f"Question #{idx + 1}: {exc}") from exc


# ---------------------------------------------------------------------------
# Exam-level validators
# ---------------------------------------------------------------------------

def validate_exam_code(code: str) -> str:
    """Sanitize and validate an exam code."""
    normalized = (code or "").strip().upper()
    if not normalized:
        raise ValueError("Exam code is required")
    if len(normalized) > 64:
        raise ValueError("Exam code must be 64 characters or fewer")
    return normalized


def validate_difficulty(difficulty: str) -> str:
    """Validate exam difficulty level."""
    normalized = (difficulty or "").strip().lower()
    if normalized not in DIFFICULTY_LEVELS:
        raise ValueError(f"Difficulty must be one of {sorted(DIFFICULTY_LEVELS)}")
    return normalized


def validate_auto_generate_request(
    topic: str,
    difficulty: str,
    question_count: int,
    image_question_count: int = 0,
    diagram_question_count: int = 0,
) -> None:
    """Full validation of an auto-generation request."""
    if not (topic or "").strip():
        raise ValueError("Topic is required")
    validate_difficulty(difficulty)
    if not (MIN_QUESTION_COUNT <= question_count <= MAX_QUESTION_COUNT):
        raise ValueError(f"question_count must be between {MIN_QUESTION_COUNT} and {MAX_QUESTION_COUNT}")
    if not (0 <= image_question_count <= MAX_IMAGE_QUESTIONS):
        raise ValueError(f"image_question_count must be between 0 and {MAX_IMAGE_QUESTIONS}")
    if not (0 <= diagram_question_count <= MAX_DIAGRAM_QUESTIONS):
        raise ValueError(f"diagram_question_count must be between 0 and {MAX_DIAGRAM_QUESTIONS}")


# ---------------------------------------------------------------------------
# Student-facing validators
# ---------------------------------------------------------------------------

def validate_verification_code(code: str) -> str:
    """Validate an OTP/verification code."""
    stripped = (code or "").strip()
    if not stripped:
        raise ValueError("Verification code is required")
    if not stripped.isdigit() or len(stripped) != 6:
        raise ValueError("Verification code must be a 6-digit number")
    return stripped
