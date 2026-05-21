"""
ai_question_agent.py
=====================
Primary AI orchestrator for the question-generation system.

This module coordinates:
  1. Multiple Groq API batches to build a large candidate pool
  2. Quality filtering (scenario richness, option diversity)
  3. Deduplication against the existing question bank
  4. Fallback to deterministic generators when needed
  5. Visual-marker attachment post-selection

Public API:
    generate_questions_with_ai_agent(...)
"""

from __future__ import annotations

from .fallback_generator import generate_mcq_set, _is_reasoning_topic as _reasoning_topic_check
from .question_formatter import apply_visual_markers, prompt_key, strip_visual_markers
from .groq_service import generate_mcq_set_with_groq


# ---------------------------------------------------------------------------
# Quality filter
# ---------------------------------------------------------------------------

def _is_high_quality_prompt(prompt: str, topic: str) -> bool:
    text = " ".join((prompt or "").strip().lower().split())
    reasoning_topic = _reasoning_topic_check(topic)

    if len(text) < (45 if reasoning_topic else 90):
        return False

    generic_markers = [
        "what should they do first", "what is the first step", "which is true",
        "which is correct", "define ", "program ", "case ", "generic",
    ]
    if any(marker in text for marker in generic_markers):
        return False

    scenario_markers = [
        "team", "incident", "workflow", "shipment", "audit", "system", "client",
        "operator", "engineer", "manager", "minutes", "hours", "km", "%",
    ]
    reasoning_markers = [
        "father", "mother", "brother", "sister", "uncle", "aunt",
        "cousin", "grand", "relation", "family", "husband", "wife", "son", "daughter",
    ]
    if reasoning_topic:
        if not any(marker in text for marker in reasoning_markers):
            return False
    else:
        if not any(marker in text for marker in scenario_markers):
            return False

    quality_dimensions = 0
    if any(r in text for r in ["manager", "analyst", "engineer", "lead", "administrator", "operator", "coordinator"]):
        quality_dimensions += 1
    if any(c in text for c in ["deadline", "budget", "sla", "compliance", "risk", "outage", "capacity", "latency", "throughput"]):
        quality_dimensions += 1
    if any(g in text for g in ["must", "target", "objective", "reduce", "improve", "maintain", "achieve"]):
        quality_dimensions += 1
    if any(ch.isdigit() for ch in text):
        quality_dimensions += 1
    if not reasoning_topic and quality_dimensions < 2:
        return False

    topic_tokens = {token for token in topic.lower().split() if len(token) > 3}
    if topic_tokens and not any(token in text for token in topic_tokens):
        return False

    return True


def _is_high_quality_question(question: dict, topic: str) -> bool:
    prompt = str(question.get("prompt", ""))
    if not _is_high_quality_prompt(prompt, topic):
        return False

    options = [
        str(question.get("option_a", "")).strip(),
        str(question.get("option_b", "")).strip(),
        str(question.get("option_c", "")).strip(),
        str(question.get("option_d", "")).strip(),
    ]

    min_option_len = 3 if _reasoning_topic_check(topic) else 8
    if any(len(o) < min_option_len for o in options):
        return False
    if len({o.lower() for o in options}) < 4:
        return False

    trivial_options = {"100%", "50%", "20%", "0%"}
    if sum(1 for o in options if o in trivial_options) >= 2:
        return False

    return True


# ---------------------------------------------------------------------------
# Candidate collection
# ---------------------------------------------------------------------------

async def _collect_groq_candidates(
    topic: str,
    difficulty: str,
    question_count: int,
    image_question_count: int,
    diagram_question_count: int,
    admin_request: str | None,
    groq_api_key: str,
    groq_api_keys: str,
    groq_model: str,
) -> list[dict]:
    candidates: list[dict] = []
    target_pool_size = max(question_count * 2, question_count + 8)
    batch_count = min(10, max(5, question_count // 2))

    attempts = [
        f"{(admin_request or '').strip()} Focus on practical workplace decisions and numeric reasoning where relevant.",
        f"{(admin_request or '').strip()} Avoid theory-only prompts and include operational constraints in each scenario.",
        f"{(admin_request or '').strip()} Ensure each question has unique context and non-obvious distractors.",
        admin_request,
        "Generate high-quality topic-specific questions with diverse contexts.",
        "Generate clear, unambiguous expert-level MCQs with realistic reasoning requirements.",
    ]

    for attempt_index, request_hint in enumerate(attempts):
        try:
            batch = await generate_mcq_set_with_groq(
                topic=topic,
                difficulty=difficulty,
                question_count=batch_count,
                image_question_count=0,   # Apply visual markers after selection
                diagram_question_count=0,
                admin_request=f"{(request_hint or '').strip()} Batch {attempt_index + 1}",
                groq_api_key=groq_api_key,
                groq_api_keys=groq_api_keys,
                groq_model=groq_model,
            )
            candidates.extend(batch)
        except Exception:
            continue

        if len(candidates) >= target_pool_size:
            break

    return candidates


# ---------------------------------------------------------------------------
# Public orchestrator
# ---------------------------------------------------------------------------

async def generate_questions_with_ai_agent(
    topic: str,
    difficulty: str,
    question_count: int,
    image_question_count: int,
    diagram_question_count: int,
    admin_request: str | None,
    existing_prompt_keys: set[str],
    groq_api_key: str,
    groq_api_keys: str,
    groq_model: str = "llama-3.3-70b-versatile",
) -> list[dict]:
    """
    Generate high-quality unique MCQ questions for a given topic.

    Raises:
        ValueError: if GROQ keys are not configured or insufficient questions generated.
    """
    if not (groq_api_key or groq_api_keys):
        raise ValueError(
            "High-quality AI generation requires GROQ_API_KEY. "
            "Add it to .env and restart the API service."
        )

    candidates = await _collect_groq_candidates(
        topic=topic,
        difficulty=difficulty,
        question_count=question_count,
        image_question_count=image_question_count,
        diagram_question_count=diagram_question_count,
        admin_request=admin_request,
        groq_api_key=groq_api_key,
        groq_api_keys=groq_api_keys,
        groq_model=groq_model,
    )

    # Fall back to deterministic generator if Groq returned nothing
    if not candidates:
        seed_offset = len(existing_prompt_keys) % 101
        fallback = generate_mcq_set(topic, difficulty, question_count, start_index=seed_offset)
        return apply_visual_markers(fallback, topic, image_question_count, diagram_question_count)

    selected: list[dict] = []
    seen = set(existing_prompt_keys)
    selected_keys: set[str] = set()
    backup_pool: list[dict] = []

    for q in candidates:
        qprompt = q.get("prompt", "")
        key = prompt_key(qprompt)
        if not key or key in seen:
            continue
        if _is_high_quality_question(q, topic):
            seen.add(key)
            selected_keys.add(key)
            selected.append(q)
            if len(selected) >= question_count:
                return apply_visual_markers(selected, topic, image_question_count, diagram_question_count)
        else:
            backup_pool.append(q)

    for q in backup_pool:
        key = prompt_key(q.get("prompt", ""))
        if not key or key in seen:
            continue
        seen.add(key)
        selected_keys.add(key)
        selected.append(q)
        if len(selected) >= question_count:
            return apply_visual_markers(selected, topic, image_question_count, diagram_question_count)

    # Top-up with unique-within-request candidates if bank overlap is high
    if len(selected) < question_count:
        for q in candidates:
            key = prompt_key(q.get("prompt", ""))
            if not key or key in selected_keys:
                continue
            selected_keys.add(key)
            selected.append(q)
            if len(selected) >= question_count:
                return apply_visual_markers(selected, topic, image_question_count, diagram_question_count)

    raise ValueError(
        "AI model did not return enough usable questions. "
        "Retry with a more specific admin request."
    )
