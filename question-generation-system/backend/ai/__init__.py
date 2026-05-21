"""
question-generation-system / backend / ai
==========================================
Isolated AI layer for question generation.

Exports:
    generate_questions_with_ai_agent  — primary orchestrator
    generate_mcq_set_with_groq        — Groq API wrapper
    generate_mcq_set                  — deterministic fallback generator
    extract_mcq_from_pdf_text         — PDF ingestion via AI
"""

from .ai_question_agent import generate_questions_with_ai_agent
from .groq_service import generate_mcq_set_with_groq, extract_mcq_from_pdf_text
from .fallback_generator import generate_mcq_set

__all__ = [
    "generate_questions_with_ai_agent",
    "generate_mcq_set_with_groq",
    "generate_mcq_set",
    "extract_mcq_from_pdf_text",
]
