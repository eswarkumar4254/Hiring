"""
question_formatter.py
=====================
Utilities for normalising, parsing, and enriching raw question dicts
coming from both the AI layer and static fallback generators.

Responsibilities:
  • Strip and re-apply visual markers ([[IMAGE_URL]], [[DIAGRAM_MERMAID]], etc.)
  • Convert between the MCQGenerator (frontend-rich) format and the backend flat format
  • Validate option sets
  • Apply image / diagram markers post-selection
"""

from __future__ import annotations

import json
import re
from typing import Any
from urllib.parse import quote


# ---------------------------------------------------------------------------
# Visual marker constants
# ---------------------------------------------------------------------------

MARKER_IMAGE_URL = "[[IMAGE_URL]]"
MARKER_IMAGE_ALT = "[[IMAGE_ALT]]"
MARKER_DIAGRAM_MERMAID = "[[DIAGRAM_MERMAID]]"
MARKER_DIAGRAM_ALT = "[[DIAGRAM_ALT]]"

IMAGE_PLACEHOLDER_BASE = "https://dummyimage.com/960x540/0f172a/e2e8f0.png&text="


# ---------------------------------------------------------------------------
# Prompt-key helpers (deduplication)
# ---------------------------------------------------------------------------

def prompt_key(prompt: str) -> str:
    """Normalised whitespace-collapsed lowercase key for deduplication."""
    return " ".join((prompt or "").strip().lower().split())


# ---------------------------------------------------------------------------
# Visual-marker manipulation
# ---------------------------------------------------------------------------

def strip_visual_markers(prompt: str) -> str:
    """Remove all [[*]] visual marker lines from a prompt string."""
    lines = []
    for line in (prompt or "").splitlines():
        stripped = line.strip()
        if stripped.startswith(MARKER_IMAGE_URL):
            continue
        if stripped.startswith(MARKER_IMAGE_ALT):
            continue
        if stripped.startswith(MARKER_DIAGRAM_MERMAID):
            continue
        if stripped.startswith(MARKER_DIAGRAM_ALT):
            continue
        lines.append(line)
    return "\n".join(lines).strip()


def apply_visual_markers(
    questions: list[dict],
    topic: str,
    image_question_count: int,
    diagram_question_count: int,
) -> list[dict]:
    """Attach image / diagram marker lines to the first N questions."""
    image_question_count = max(0, min(image_question_count, len(questions)))
    diagram_question_count = max(0, min(diagram_question_count, len(questions)))

    enriched = []
    for idx, q in enumerate(questions):
        prompt = strip_visual_markers(str(q.get("prompt", "")).strip())

        if idx < image_question_count:
            label = quote(f"{topic} visual {idx + 1}")
            image_url = f"{IMAGE_PLACEHOLDER_BASE}{label}"
            prompt = (
                f"{prompt}\n{MARKER_IMAGE_URL}{image_url}"
                f"\n{MARKER_IMAGE_ALT}Reference visual for {topic} scenario {idx + 1}"
            )

        if idx < diagram_question_count:
            diagram = "flowchart TD;A[Input]-->B[Process];B-->C[Validation];C-->D[Output]"
            prompt = (
                f"{prompt}\n{MARKER_DIAGRAM_MERMAID}{diagram}"
                f"\n{MARKER_DIAGRAM_ALT}Process flow diagram"
            )

        enriched.append({**q, "prompt": prompt})

    return enriched


# ---------------------------------------------------------------------------
# Backend flat-format normaliser (used by groq_service output)
# ---------------------------------------------------------------------------

def normalize_flat_question(item: dict[str, Any], topic: str, idx: int) -> dict[str, Any]:
    """
    Validate and normalise a raw dict from the Groq response into the canonical
    backend flat format:
        {prompt, option_a, option_b, option_c, option_d, correct_option, topic}

    Raises ValueError if required fields are missing or invalid.
    """
    prompt = str(item.get("prompt", "")).strip()
    option_a = str(item.get("option_a", "")).strip()
    option_b = str(item.get("option_b", "")).strip()
    option_c = str(item.get("option_c", "")).strip()
    option_d = str(item.get("option_d", "")).strip()
    correct_option = str(item.get("correct_option", "")).strip().upper()

    if not prompt or not option_a or not option_b or not option_c or not option_d:
        raise ValueError(f"Question #{idx + 1} has missing fields")

    if correct_option not in {"A", "B", "C", "D"}:
        raise ValueError(f"Question #{idx + 1} has invalid correct option: '{correct_option}'")

    # Attach inline image/diagram markers if the AI included them
    image_url = str(item.get("image_url", "")).strip()
    image_alt = str(item.get("image_alt", "")).strip()
    if image_url:
        alt = image_alt or f"Illustration for {topic} question {idx + 1}"
        prompt = f"{prompt}\n{MARKER_IMAGE_URL}{image_url}\n{MARKER_IMAGE_ALT}{alt}"

    diagram_mermaid = str(item.get("diagram_mermaid", "")).strip()
    diagram_alt = str(item.get("diagram_alt", "")).strip()
    if diagram_mermaid:
        alt = diagram_alt or f"Diagram for {topic} question {idx + 1}"
        prompt = f"{prompt}\n{MARKER_DIAGRAM_MERMAID}{diagram_mermaid}\n{MARKER_DIAGRAM_ALT}{alt}"

    return {
        "prompt": prompt,
        "option_a": option_a,
        "option_b": option_b,
        "option_c": option_c,
        "option_d": option_d,
        "correct_option": correct_option,
        "topic": str(item.get("topic", topic)).strip().lower() or topic.lower(),
    }


# ---------------------------------------------------------------------------
# Frontend-rich format → backend flat format (used by MCQGenerator publish)
# ---------------------------------------------------------------------------

def rich_to_backend_format(question: dict, topic: str) -> dict[str, Any]:
    """
    Convert the rich MCQGenerator JSON format (with options as {A,B,C,D} dict
    and separate diagram field) into the backend flat format used for DB storage.
    """
    opts = question.get("options") or {}
    prompt = question.get("question") or ""
    if question.get("diagram"):
        prompt = (
            f"{prompt}\n{MARKER_DIAGRAM_MERMAID}{question['diagram']}"
            f"\n{MARKER_DIAGRAM_ALT}Diagram for {topic} question"
        )
    return {
        "prompt": prompt,
        "option_a": opts.get("A", ""),
        "option_b": opts.get("B", ""),
        "option_c": opts.get("C", ""),
        "option_d": opts.get("D", ""),
        "correct_option": question.get("correct_answer", "A"),
        "topic": topic.lower(),
        "sub_topic": (question.get("sub_topic") or "general").lower(),
    }


# ---------------------------------------------------------------------------
# JSON extraction helper (handles markdown fences)
# ---------------------------------------------------------------------------

def extract_json_from_response(raw: str) -> dict[str, Any]:
    """
    Extract a JSON object from a model response that may include markdown fences
    or other surrounding text.
    """
    text = (raw or "").strip()
    if not text:
        raise ValueError("Empty model response")

    # Direct parse first
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # Fallback for markdown-fenced responses
    match = re.search(r"```(?:json)?\s*(\{[\s\S]*\})\s*```", text)
    if not match:
        raise ValueError("Model did not return valid JSON")

    parsed = json.loads(match.group(1))
    if not isinstance(parsed, dict):
        raise ValueError("Invalid JSON object shape")
    return parsed
