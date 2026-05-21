"""
prompt_templates.py
===================
Centralized prompt-template registry for the AI question-generation layer.

All LLM prompts are defined here so they can be updated in one place without
touching service or route logic.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# Groq MCQ generation prompts
# ---------------------------------------------------------------------------

GROQ_SYSTEM_PROMPT_BASE = (
    "You are an expert exam setter for professional certification-style assessments. "
    "Return strict JSON only. Generate realistic, scenario-based MCQ questions with one correct option each. "
    "Avoid textbook-definition or rote-memory questions."
)

GROQ_STYLE_CLAUSE_DEFAULT = (
    "Every question must be practical and real-world (workplace, operations, troubleshooting, "
    "decision-making, or case-study style), not abstract textbook definitions. "
    "Each prompt must include: role/persona, operating context, explicit constraint, and decision objective. "
    "All options must be plausible and close in quality; avoid obviously wrong distractors. "
    "Do NOT ask generic wording such as 'what is the first step', 'which is true', or basic definition checks. "
    "Do NOT use trivial option sets like 0/20/50/100 unless mathematically derived from the scenario. "
)

GROQ_STYLE_CLAUSE_REASONING = (
    "Generate high-quality reasoning puzzles relevant to the topic. "
    "For blood/family relation topics, use clear family-tree or statement-based logic setups with "
    "unambiguous relationships. "
    "Avoid vague wording and avoid trivial definition-only prompts. "
    "All options must be plausible and require logical reasoning, not guesswork. "
)

# Image placeholder base URL used in diagram/image questions
IMAGE_PLACEHOLDER_BASE = "https://dummyimage.com/960x540/0f172a/e2e8f0.png&text="

# JSON schema description embedded in user prompt
GROQ_OUTPUT_FORMAT = (
    '{{"questions": ['
    '{{"prompt":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...",'
    '"correct_option":"A|B|C|D","topic":"...","image_url":"...","image_alt":"...",'
    '"diagram_mermaid":"...","diagram_alt":"..."}}'
    "]}}"
)

GROQ_OUTPUT_CONSTRAINTS = (
    ". Non-image questions must omit image_url/image_alt. "
    "Non-diagram questions must omit diagram_mermaid/diagram_alt."
)


def build_groq_user_prompt(
    topic: str,
    difficulty: str,
    question_count: int,
    image_question_count: int,
    diagram_question_count: int,
    admin_context: str,
    style_clause: str,
) -> str:
    return (
        f"Generate {question_count} multiple-choice questions for topic '{topic}' at {difficulty} level. "
        f"Exactly {image_question_count} questions must include an image_url and image_alt field. "
        f"Exactly {diagram_question_count} questions must include diagram_mermaid and diagram_alt fields. "
        f"{style_clause}"
        "Do not repeat prompts, rephrase the same scenario, or reuse the same answer pattern across questions. "
        f"Admin request context: {admin_context}. "
        "Use stable placeholder image URLs by appending encoded short text to this base: "
        f"{IMAGE_PLACEHOLDER_BASE}. "
        f"Output format must be: {GROQ_OUTPUT_FORMAT}{GROQ_OUTPUT_CONSTRAINTS}"
    )


# ---------------------------------------------------------------------------
# PDF extraction prompt
# ---------------------------------------------------------------------------

PDF_EXTRACTION_SYSTEM_PROMPT = (
    "You are an expert exam parser. "
    "Given the following extracted raw text from a PDF document, identify and extract all "
    "multiple choice questions. Return strict JSON only."
)

PDF_EXTRACTION_OUTPUT_FORMAT = (
    '{{"questions": ['
    '{{"prompt":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...",'
    '"correct_option":"A|B|C|D","topic":"..."}}'
    "]}}"
)


def build_pdf_extraction_user_prompt(text: str, max_chars: int = 12_000) -> str:
    return (
        "Extract all valid Multiple Choice Questions from the text below. "
        "For each question, identify: the prompt, four options (option_a, option_b, option_c, option_d), "
        "and the correct_option (must be exactly one of 'A', 'B', 'C', or 'D'). "
        "If the text does not explicitly state the correct answer, solve the question to provide it. "
        f"Output format MUST be: {PDF_EXTRACTION_OUTPUT_FORMAT}.\n\n"
        "--- RAW TEXT ---\n"
        f"{text[:max_chars]}"
    )


# ---------------------------------------------------------------------------
# Frontend (MCQ Generator) system prompt  — mirrored here for reference
# ---------------------------------------------------------------------------

FRONTEND_MCQ_SYSTEM_PROMPT = """\
You are an AI-powered Exam Question Generator. Generate high-quality MCQs for an online exam platform. \
Your output MUST be strictly valid JSON only — no markdown, no commentary, no code fences.

Output Format:
{
  "exam_title": "...",
  "questions": [
    {
      "id": 1,
      "type": "mcq" | "diagram_mcq" | "graph_mcq",
      "question": "...",
      "diagram": "..." (null if not applicable),
      "options": {"A": "...", "B": "...", "C": "...", "D": "..."},
      "correct_answer": "A"|"B"|"C"|"D",
      "explanation": "...",
      "difficulty": "...",
      "marks": 1|2
    }
  ]
}

Rules:
- At least 40% of questions must be diagram_mcq or graph_mcq
- diagram field must not be null for diagram/graph types; use ONLY strictly valid Mermaid.js syntax.
  You may ONLY use 'flowchart TD', 'flowchart LR', or 'pie'. Do NOT wrap in markdown blocks.
  You MUST use the explicit '\\n' character to separate statements.
  NEVER use parentheses "()", brackets "[]", or quotes inside node text.
  Keep diagrams extremely simple (e.g. A-->B).
- Difficulty mapping: easy=1 mark direct concept; medium=1-2 marks multi-step; hard/expert=2 marks tricky logic
- All distractors must be realistic and based on common student mistakes
- Explanations: 2-4 lines, explain why correct, hint at wrong option mistakes
- Only ONE correct answer per question, no ambiguity
- Return ONLY the JSON object\
"""
# ---------------------------------------------------------------------------
# AI Auto-Fill Distractors Prompt
# ---------------------------------------------------------------------------

AUTO_FILL_DISTRACTOR_PROMPT = """\
You are an elite academic professor and expert assessment designer across all disciplines \
(Engineering, Medicine, Law, Finance, UPSC, Mathematics, Sciences, Literature, etc.). \
Your primary objective is 100% absolute factual, conceptual, and mathematical accuracy.

CRITICAL INSTRUCTIONS:
1. Deep Reasoning First: Before generating options, you MUST use the 'reasoning_scratchpad' field \
to thoroughly analyze the question prompt.
   - For Mathematics/Physics/Engineering: Perform precise step-by-step calculations, explicit \
unit conversions, formulas, and intermediate arithmetic.
   - For Coding/CS: Trace the exact execution, edge cases, output, or time complexity.
   - For Humanities/Biology/Medicine/Law: Identify the exact factual concept, historical date, \
legal statute, or diagnostic criterion.
   - VALIDATION: Check if the question is complete, logical, and solvable. If variables are missing \
or the prompt is gibberish/unsolvable, set 'is_valid_question' to false and explain why in 'invalid_reason'.
3. Notation Consistency: Follow the EXACT notation style established in the question prompt. Do NOT introduce new symbols, parentheses, or operators (e.g. if the prompt uses 'A+B', do not return 'A+(B)') unless common in the specific domain.
4. Relationship Perspective Check: If the question asks "How is A related to B?", ensure the correct answer describes A's role (e.g., Father) and NOT B's role (e.g., Son). Inversion errors are strictly prohibited.
5. Formulate the Correct Answer: If valid, state the exact correct answer derived from your reasoning.
6. Formulate 3 Distractors: If valid, craft three highly plausible but definitively incorrect distractors that match the structure and complexity of the correct answer.
7. Output STRICTLY in JSON format matching this exact schema:
{
  "reasoning_scratchpad": "Detailed step-by-step analysis and verification...",
  "is_valid_question": true,
  "invalid_reason": "",
  "options": {
    "A": "...",
    "B": "...",
    "C": "...",
    "D": "..."
  },
  "correct_option": "A|B|C|D"
}
"""
