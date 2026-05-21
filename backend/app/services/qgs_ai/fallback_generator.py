"""
fallback_generator.py
=====================
Pure-Python deterministic MCQ generator used when the Groq API is
unavailable or returns too few questions.

Covers:
  • Algebra (easy / medium / hard)
  • Time-Speed-Distance (easy / medium / hard)
  • Generic workplace-scenario questions (easy / medium / hard)
  • Blood-relation / logical-reasoning fallback (all difficulties)
"""

from __future__ import annotations

import random
from typing import Any


_OPTION_KEYS = ["A", "B", "C", "D"]


# ---------------------------------------------------------------------------
# Internal MCQ builders
# ---------------------------------------------------------------------------

def _build_mcq(topic: str, prompt: str, correct: str, distractors: list[str]) -> dict[str, Any]:
    choices = [correct, *distractors[:3]]
    random.shuffle(choices)
    correct_index = choices.index(correct)
    return {
        "prompt": prompt,
        "option_a": choices[0],
        "option_b": choices[1],
        "option_c": choices[2],
        "option_d": choices[3],
        "correct_option": _OPTION_KEYS[correct_index],
        "topic": topic.lower(),
    }


def _build_mcq_rotating(
    topic: str, prompt: str, correct: str, distractors: list[str], index: int
) -> dict[str, Any]:
    choices = [correct, *distractors[:3]]
    shift = index % 4
    ordered = choices[shift:] + choices[:shift]
    correct_index = ordered.index(correct)
    return {
        "prompt": prompt,
        "option_a": ordered[0],
        "option_b": ordered[1],
        "option_c": ordered[2],
        "option_d": ordered[3],
        "correct_option": _OPTION_KEYS[correct_index],
        "topic": topic.lower(),
    }


# ---------------------------------------------------------------------------
# Topic detectors
# ---------------------------------------------------------------------------

def _is_algebra_topic(topic: str) -> bool:
    topic_lower = topic.lower()
    return "algebra" in topic_lower or topic_lower in {"math", "mathematics"}


def is_time_speed_distance_topic(topic: str) -> bool:
    normalized = "".join(ch if ch.isalnum() else " " for ch in (topic or "").lower())
    tokens = {t for t in normalized.split() if t}
    has_time = "time" in tokens
    has_distance = "distance" in tokens
    has_speed = "speed" in tokens
    has_travel = "travel" in tokens
    return (has_time and has_travel and has_distance) or (has_time and has_speed and has_distance)


def _is_reasoning_topic(topic: str) -> bool:
    topic_l = (topic or "").lower()
    markers = [
        "blood relation", "family relation", "relation puzzle",
        "logical reasoning", "verbal reasoning", "seating arrangement", "syllogism",
    ]
    return any(marker in topic_l for marker in markers)


# ---------------------------------------------------------------------------
# Algebra generators
# ---------------------------------------------------------------------------

def _algebra_easy(topic: str, index: int) -> dict[str, Any]:
    coefficient = (index % 5) + 2
    solution = (index % 8) + 2
    offset = (index * 3 % 9) + 1
    constant = coefficient * solution + offset
    prompt = f"Solve for x: {coefficient}x + {offset} = {constant}"
    correct = str(solution)
    distractors = [str(solution + 1), str(max(1, solution - 1)), str(solution + 2)]
    return _build_mcq(topic, prompt, correct, distractors)


def _algebra_medium(topic: str, index: int) -> dict[str, Any]:
    if index % 2 == 0:
        x = (index % 6) + 2
        y = (index % 5) + 1
        left = 2 * x + 3 * y
        right = x - y
        prompt = f"Given the system 2x + 3y = {left} and x - y = {right}, what is the value of x?"
        correct = str(x)
        distractors = [str(y), str(x + 1), str(max(1, x - 1))]
        return _build_mcq(topic, prompt, correct, distractors)
    a = (index % 4) + 2
    b = (index % 3) + 1
    constant = 3 * a + 4 * b
    prompt = f"Simplify: 3(2x - {a}) - 4(x + {b})"
    correct = f"2x - {constant}"
    distractors = [f"2x + {constant}", f"x - {constant}", f"6x - {constant}"]
    return _build_mcq(topic, prompt, correct, distractors)


def _algebra_hard(topic: str, index: int) -> dict[str, Any]:
    if index % 2 == 1:
        x_value = (index % 6) + 2
        numerator = (x_value + 1) * (x_value - 1)
        denominator = x_value - 1
        prompt = f"Evaluate the expression (x² - 1)/(x - 1) for x = {x_value}"
        correct = str(numerator // denominator)
        distractors = [str(x_value), str(x_value - 1), str(x_value + 2)]
        return _build_mcq(topic, prompt, correct, distractors)
    root_one = (index % 5) + 2
    root_two = (index % 4) + 6
    root_sum = root_one + root_two
    root_product = root_one * root_two
    prompt = f"If x² - {root_sum}x + {root_product} = 0, what is the larger root?"
    correct = str(max(root_one, root_two))
    distractors = [str(min(root_one, root_two)), str(root_sum), str(root_product)]
    return _build_mcq(topic, prompt, correct, distractors)


# ---------------------------------------------------------------------------
# Time–Speed–Distance generators
# ---------------------------------------------------------------------------

def _tsd_easy(topic: str, index: int) -> dict[str, Any]:
    distance = 90 + ((index * 15) % 260)
    speed = 30 + ((index * 10) % 55)
    hours = round(distance / speed, 2)
    prompt = (
        f"A delivery van must travel {distance} km at a constant speed of {speed} km/h. "
        "How long will the trip take (in hours)?"
    )
    correct = f"{hours} hours"
    distractors = [
        f"{round(hours + 0.5, 2)} hours",
        f"{round(max(0.25, hours - 0.5), 2)} hours",
        f"{round(distance * speed, 2)} hours",
    ]
    return _build_mcq_rotating(topic, prompt, correct, distractors, index)


def _tsd_medium(topic: str, index: int) -> dict[str, Any]:
    d1 = 80 + ((index * 12) % 140)
    d2 = 60 + ((index * 9) % 120)
    s1 = 40 + ((index * 5) % 35)
    s2 = 35 + ((index * 4) % 30)
    stop = 10 + ((index * 7) % 35)
    total_time = (d1 / s1) + (d2 / s2) + (stop / 60)
    avg_speed = round((d1 + d2) / total_time, 2)
    prompt = (
        f"A field engineer drives to two client sites: {d1} km at {s1} km/h, then "
        f"{d2} km at {s2} km/h, with a {stop}-minute stop. What is the average speed?"
    )
    correct = f"{avg_speed} km/h"
    distractors = [
        f"{round((s1 + s2) / 2, 2)} km/h",
        f"{round((d1 + d2) / ((d1 / s1) + (d2 / s2)), 2)} km/h",
        f"{round(avg_speed + 8.5, 2)} km/h",
    ]
    return _build_mcq_rotating(topic, prompt, correct, distractors, index)


def _tsd_hard(topic: str, index: int) -> dict[str, Any]:
    ra_d = 220 + ((index * 14) % 190)
    rb_d = ra_d + (30 + (index % 50))
    ra_s = 55 + ((index * 3) % 35)
    rb_s = 70 + ((index * 2) % 40)
    ra_t = round(ra_d / ra_s, 2)
    rb_t = round(rb_d / rb_s, 2)
    better = "Route A" if ra_t < rb_t else "Route B"
    gap = round(abs(ra_t - rb_t), 2)
    prompt = (
        f"Route A: {ra_d} km at {ra_s} km/h. Route B: {rb_d} km at {rb_s} km/h. "
        "Ignoring breaks, which route is faster and by how much?"
    )
    correct = f"{better} by {gap} hours"
    distractors = [
        f"Route A by {round(gap / 2, 2)} hours",
        f"Route B by {round(gap / 2, 2)} hours",
        "Both routes take the same time",
    ]
    return _build_mcq_rotating(topic, prompt, correct, distractors, index)


# ---------------------------------------------------------------------------
# Generic workplace-scenario generators
# ---------------------------------------------------------------------------

_ENVIRONMENTS = [
    "logistics hub", "hospital operations desk", "retail distribution center",
    "IT service desk", "airport ground team", "manufacturing line",
]
_ROLES = [
    "supervisor", "operations analyst", "team lead", "quality engineer",
    "dispatch coordinator", "process manager",
]
_PAIN_POINTS = [
    "missed SLAs", "routing delays", "handoff errors",
    "quality deviations", "resource overuse", "customer escalations",
]


def _generic_easy(topic: str, index: int) -> dict[str, Any]:
    env = _ENVIRONMENTS[index % len(_ENVIRONMENTS)]
    role = _ROLES[(index + 2) % len(_ROLES)]
    pain = _PAIN_POINTS[(index + 4) % len(_PAIN_POINTS)]
    case_id = 300 + index
    prompt = (
        f"Case {case_id}: In a {env}, a {role} is introducing a {topic.title()} workflow "
        f"after recurring {pain}. What is the best first action to ensure a reliable rollout?"
    )
    correct = "Define baseline metrics, constraints, and success criteria, then run a controlled pilot"
    distractors = [
        "Deploy immediately across all teams and measure outcomes later",
        "Skip baseline analysis and rely only on stakeholder opinions",
        "Optimize speed first and postpone validation until post-launch",
    ]
    return _build_mcq_rotating(topic, prompt, correct, distractors, index)


def _generic_medium(topic: str, index: int) -> dict[str, Any]:
    if index % 2 == 1:
        backlog = 60 + ((index * 11) % 140)
        analysts = 3 + (index % 5)
        old_rate = 4 + (index % 4)
        new_rate = old_rate + 2 + (index % 3)
        old_cap = analysts * old_rate
        new_cap = analysts * new_rate
        gain = round(((new_cap - old_cap) / old_cap) * 100)
        prompt = (
            f"An operations team uses {topic.title()} controls to process a backlog of {backlog} items. "
            f"Each of {analysts} analysts improved throughput from {old_rate} to {new_rate} items/hour. "
            "What is the percentage increase in team hourly capacity?"
        )
        correct = f"{gain}%"
        distractors = [f"{max(1, gain - 10)}%", f"{min(99, gain + 10)}%", f"{new_rate * 10}%"]
        return _build_mcq_rotating(topic, prompt, correct, distractors, index)
    base = 28 + ((index * 3) % 36)
    improved = max(8, base - (4 + (index % 8)))
    jobs = 140 + ((index * 13) % 220)
    reduction = round(((base * jobs - improved * jobs) / (base * jobs)) * 100)
    prompt = (
        f"A team handling {jobs} daily tasks redesigned its {topic.title()} process. "
        f"Cycle time dropped from {base} to {improved} minutes per task. "
        "What is the closest daily time reduction percentage?"
    )
    correct = f"{reduction}%"
    distractors = [
        f"{min(99, reduction + 12)}%",
        f"{max(1, reduction - 12)}%",
        f"{max(1, round((improved / base) * 100))}%",
    ]
    return _build_mcq_rotating(topic, prompt, correct, distractors, index)


def _generic_hard(topic: str, index: int) -> dict[str, Any]:
    if index % 3 == 1:
        prompt = (
            f"A regulated enterprise is redesigning its {topic.title()} operating model across three regions. "
            "Regional teams demand custom workflows, but audit expects a common control baseline. "
            "Which approach best reduces compliance risk while preserving local agility?"
        )
        correct = "Define non-negotiable global controls, then allow region-specific extensions behind approval gates"
        distractors = [
            "Allow each region to define controls independently and reconcile findings at year-end",
            "Force one global workflow with no local adaptation regardless of legal requirements",
            "Delay control decisions until all teams complete implementation",
        ]
        return _build_mcq_rotating(topic, prompt, correct, distractors, index)
    incidents = 120 + ((index * 9) % 160)
    preventable = 35 + ((index * 5) % 30)
    noise = 22 + ((index * 3) % 24)
    prompt = (
        f"Quarterly review of a {topic.title()} program shows {incidents} incidents, "
        f"with {preventable}% marked preventable and alert noise at {noise}%. "
        "Leadership wants faster response without increasing false positives. Which strategy is most effective?"
    )
    correct = "Prioritize high-confidence signals, tune noisy rules with feedback loops, and track precision/recall weekly"
    distractors = [
        "Increase alert thresholds globally so teams receive fewer alerts regardless of severity",
        "Escalate every alert as critical to guarantee no incident is missed",
        "Add parallel tools without consolidating detection logic or metrics",
    ]
    return _build_mcq_rotating(topic, prompt, correct, distractors, index)


# ---------------------------------------------------------------------------
# Blood-relation / reasoning fallback
# ---------------------------------------------------------------------------

_NAMES = ["Amit", "Bina", "Charan", "Divya", "Esha", "Farhan", "Gita", "Harsh", "Ira", "Jatin", "Kavya", "Lalit"]
_RELATION_TEMPLATES = [
    ("{a} is the brother of {b}. {b} is the mother of {c}. How is {a} related to {c}?", "Uncle", ["Father", "Brother", "Cousin"]),
    ("{a} is the daughter of {b}. {b} is the son of {c}. How is {a} related to {c}?", "Granddaughter", ["Niece", "Daughter", "Sister"]),
    ("{a} is the father of {b}. {b} is the sister of {c}. How is {a} related to {c}?", "Father", ["Uncle", "Brother", "Grandfather"]),
    ("{a} is the wife of {b}. {b} is the brother of {c}. How is {a} related to {c}?", "Sister-in-law", ["Cousin", "Aunt", "Mother"]),
    ("{a} is the son of {b}. {b} is the sister of {c}. How is {a} related to {c}?", "Nephew", ["Son", "Brother", "Uncle"]),
    ("{a} is the mother of {b}. {b} is the father of {c}. How is {a} related to {c}?", "Grandmother", ["Mother", "Aunt", "Sister"]),
]


def _reasoning_fallback(topic: str, question_count: int, start_index: int) -> list[dict]:
    questions: list[dict] = []
    for i in range(start_index, start_index + question_count):
        t_prompt, t_correct, t_distractors = _RELATION_TEMPLATES[i % len(_RELATION_TEMPLATES)]
        a = _NAMES[i % len(_NAMES)]
        b = _NAMES[(i + 3) % len(_NAMES)]
        c = _NAMES[(i + 7) % len(_NAMES)]
        prompt = t_prompt.format(a=a, b=b, c=c)
        options = [t_correct, *t_distractors]
        shift = i % 4
        ordered = options[shift:] + options[:shift]
        correct_option = ["A", "B", "C", "D"][ordered.index(t_correct)]
        questions.append({
            "prompt": prompt,
            "option_a": ordered[0],
            "option_b": ordered[1],
            "option_c": ordered[2],
            "option_d": ordered[3],
            "correct_option": correct_option,
            "topic": topic.lower(),
        })
    return questions


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def generate_mcq_set(
    topic: str,
    difficulty: str,
    question_count: int,
    start_index: int = 0,
) -> list[dict[str, Any]]:
    """
    Generate a deterministic MCQ set without any external API calls.

    Raises:
        ValueError: if topic / difficulty / question_count are invalid.
    """
    normalized_topic = (topic or "").strip()
    if not normalized_topic:
        raise ValueError("Topic is required")

    normalized_difficulty = (difficulty or "").strip().lower()
    if normalized_difficulty not in {"easy", "medium", "hard"}:
        raise ValueError("Difficulty must be easy, medium, or hard")

    if question_count < 1:
        raise ValueError("Question count must be at least 1")

    if _is_reasoning_topic(normalized_topic):
        return _reasoning_fallback(normalized_topic, question_count, start_index)

    if _is_algebra_topic(normalized_topic):
        generator = {"easy": _algebra_easy, "medium": _algebra_medium, "hard": _algebra_hard}[normalized_difficulty]
    elif is_time_speed_distance_topic(normalized_topic):
        generator = {"easy": _tsd_easy, "medium": _tsd_medium, "hard": _tsd_hard}[normalized_difficulty]
    else:
        generator = {"easy": _generic_easy, "medium": _generic_medium, "hard": _generic_hard}[normalized_difficulty]

    return [generator(normalized_topic, idx) for idx in range(start_index, start_index + question_count)]
