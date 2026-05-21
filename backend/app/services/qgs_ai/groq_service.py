"""
groq_service.py
===============
Groq API client for the question-generation system.

Public functions:
    generate_mcq_set_with_groq  — generate MCQ batch via Groq LLM
    extract_mcq_from_pdf_text   — parse/extract MCQs from raw PDF text
"""

from __future__ import annotations

from typing import Any

import httpx

from .prompt_templates import (
    GROQ_SYSTEM_PROMPT_BASE,
    GROQ_STYLE_CLAUSE_DEFAULT,
    GROQ_STYLE_CLAUSE_REASONING,
    build_groq_user_prompt,
    build_pdf_extraction_user_prompt,
    PDF_EXTRACTION_SYSTEM_PROMPT,
)
from .question_formatter import (
    normalize_flat_question,
    prompt_key,
    extract_json_from_response,
)


# ---------------------------------------------------------------------------
# Key management
# ---------------------------------------------------------------------------

_GROQ_KEY_INDEX = 0


def _get_groq_keys(groq_api_key: str, groq_api_keys: str) -> list[str]:
    """Build the deduplicated key list from config values."""
    keys: list[str] = []
    for raw in (groq_api_keys or "").split(","):
        key = raw.strip()
        if key:
            keys.append(key)
    fallback = (groq_api_key or "").strip()
    if fallback and fallback not in keys:
        keys.append(fallback)
    return keys


def _next_groq_key(keys: list[str]) -> str:
    global _GROQ_KEY_INDEX
    if not keys:
        raise ValueError("GROQ_API_KEY is not configured")
    key = keys[_GROQ_KEY_INDEX % len(keys)]
    _GROQ_KEY_INDEX = (_GROQ_KEY_INDEX + 1) % len(keys)
    return key


def _is_reasoning_topic(topic: str) -> bool:
    topic_l = (topic or "").lower()
    markers = [
        "blood relation", "family relation", "relation puzzle",
        "logical reasoning", "verbal reasoning", "seating arrangement", "syllogism",
    ]
    return any(marker in topic_l for marker in markers)


# ---------------------------------------------------------------------------
# MCQ generation
# ---------------------------------------------------------------------------

async def generate_mcq_set_with_groq(
    topic: str,
    difficulty: str,
    question_count: int,
    image_question_count: int,
    diagram_question_count: int,
    admin_request: str | None,
    groq_api_key: str,
    groq_api_keys: str,
    groq_model: str = "llama-3.3-70b-versatile",
) -> list[dict[str, Any]]:
    """
    Call the Groq API and return a list of normalised flat question dicts.

    Parameters:
        groq_api_key   — single key (from config.groq_api_key)
        groq_api_keys  — comma-separated key pool (from config.groq_api_keys)
        groq_model     — model identifier
    """
    groq_keys = _get_groq_keys(groq_api_key, groq_api_keys)
    if not groq_keys:
        raise ValueError("GROQ_API_KEY is not configured")

    image_question_count = max(0, min(image_question_count, question_count))
    diagram_question_count = max(0, min(diagram_question_count, question_count))

    admin_context = (admin_request or "").strip() or "none provided"
    style_clause = GROQ_STYLE_CLAUSE_REASONING if _is_reasoning_topic(topic) else GROQ_STYLE_CLAUSE_DEFAULT

    system_prompt = GROQ_SYSTEM_PROMPT_BASE
    user_prompt = build_groq_user_prompt(
        topic=topic,
        difficulty=difficulty,
        question_count=question_count,
        image_question_count=image_question_count,
        diagram_question_count=diagram_question_count,
        admin_context=admin_context,
        style_clause=style_clause,
    )

    last_error: Exception | None = None
    payload = None
    async with httpx.AsyncClient(timeout=45.0) as client:
        for _ in range(len(groq_keys)):
            api_key = _next_groq_key(groq_keys)
            try:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": groq_model,
                        "temperature": 0.7,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                response.raise_for_status()
                payload = response.json()
                break
            except Exception as exc:
                last_error = exc
                continue

    if payload is None:
        raise ValueError(f"Groq request failed across all configured keys: {last_error}")

    content = payload.get("choices", [{}])[0].get("message", {}).get("content", "")
    parsed = extract_json_from_response(content)

    questions = parsed.get("questions")
    if not isinstance(questions, list) or not questions:
        raise ValueError("Groq response does not include questions list")

    normalized: list[dict[str, Any]] = []
    seen_prompts: set[str] = set()
    for idx, item in enumerate(questions):
        if not isinstance(item, dict):
            raise ValueError("Groq question item must be an object")
        try:
            norm_q = normalize_flat_question(item, topic, idx)
        except ValueError:
            continue
        key = prompt_key(norm_q["prompt"])
        if key in seen_prompts:
            continue
        seen_prompts.add(key)
        normalized.append(norm_q)
        if len(normalized) >= max(question_count * 2, question_count + 6):
            break

    if len(normalized) < min(3, question_count):
        raise ValueError("Groq returned too few usable questions")

    return normalized


# ---------------------------------------------------------------------------
# PDF extraction
# ---------------------------------------------------------------------------

async def extract_mcq_from_pdf_text(
    text: str,
    groq_api_key: str,
    groq_api_keys: str,
    groq_model: str = "llama-3.3-70b-versatile",
) -> list[dict[str, Any]]:
    """
    Extract MCQs from raw PDF text using the Groq API.
    Returns normalised flat question dicts.
    """
    groq_keys = _get_groq_keys(groq_api_key, groq_api_keys)
    if not groq_keys:
        raise ValueError("GROQ_API_KEY is not configured")

    system_prompt = PDF_EXTRACTION_SYSTEM_PROMPT
    user_prompt = build_pdf_extraction_user_prompt(text)

    last_error: Exception | None = None
    payload = None
    async with httpx.AsyncClient(timeout=60.0) as client:
        for _ in range(len(groq_keys)):
            api_key = _next_groq_key(groq_keys)
            try:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": groq_model,
                        "temperature": 0.2,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                response.raise_for_status()
                payload = response.json()
                break
            except Exception as exc:
                last_error = exc
                continue

    if payload is None:
        raise ValueError(f"Groq request failed across all configured keys: {last_error}")

    content = payload.get("choices", [{}])[0].get("message", {}).get("content", "")
    parsed = extract_json_from_response(content)

    questions = parsed.get("questions")
    if not isinstance(questions, list) or not questions:
        raise ValueError("Groq response does not include questions list")

    normalized: list[dict[str, Any]] = []
    for idx, item in enumerate(questions):
        if not isinstance(item, dict):
            continue
        try:
            normalized.append(normalize_flat_question(item, "general", idx))
        except Exception:
            continue

    return normalized
async def auto_fill_distractors_with_groq(
    prompt: str,
    difficulty: str,
    groq_api_key: str,
    groq_api_keys: str,
    groq_model: str = "llama-3.3-70b-versatile",
) -> dict[str, Any]:
    """
    Generate options/distractors for a specific question prompt using 
    elite reasoning logic.
    """
    from .prompt_templates import AUTO_FILL_DISTRACTOR_PROMPT
    
    groq_keys = _get_groq_keys(groq_api_key, groq_api_keys)
    if not groq_keys:
        raise ValueError("GROQ_API_KEY is not configured")

    system_prompt = AUTO_FILL_DISTRACTOR_PROMPT
    user_prompt = f"Question Prompt: \"{prompt}\"\nTarget Difficulty: {difficulty}\nGenerate JSON."

    last_error: Exception | None = None
    payload = None
    async with httpx.AsyncClient(timeout=45.0) as client:
        for _ in range(len(groq_keys)):
            api_key = _next_groq_key(groq_keys)
            try:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": groq_model,
                        "temperature": 0.1,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                response.raise_for_status()
                payload = response.json()
                break
            except Exception as exc:
                last_error = exc
                continue

    if payload is None:
        raise ValueError(f"Groq request failed: {last_error}")

    content = payload.get("choices", [{}])[0].get("message", {}).get("content", "")
    return extract_json_from_response(content)
