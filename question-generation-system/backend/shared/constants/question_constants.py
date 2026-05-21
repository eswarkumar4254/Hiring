"""
constants/question_constants.py
================================
Domain constants used across question-generation admin and student modules.
"""

# Allowed difficulty levels
DIFFICULTY_LEVELS = {"easy", "medium", "hard"}

# Option keys for MCQ answers
OPTION_KEYS = ["A", "B", "C", "D"]

# Maximum questions per auto-generate request
MAX_QUESTION_COUNT = 50
MIN_QUESTION_COUNT = 3

# Maximum visual markers per exam
MAX_IMAGE_QUESTIONS = 20
MAX_DIAGRAM_QUESTIONS = 20

# Quality thresholds
MIN_PROMPT_LENGTH_GENERAL = 90
MIN_PROMPT_LENGTH_REASONING = 45
MIN_OPTION_LENGTH_GENERAL = 8
MIN_OPTION_LENGTH_REASONING = 3

# Groq API
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile"
GROQ_TIMEOUT_SECONDS = 45.0
GROQ_PDF_TIMEOUT_SECONDS = 60.0

# Image placeholder
IMAGE_PLACEHOLDER_BASE = "https://dummyimage.com/960x540/0f172a/e2e8f0.png&text="

# Visual marker tokens
MARKER_IMAGE_URL = "[[IMAGE_URL]]"
MARKER_IMAGE_ALT = "[[IMAGE_ALT]]"
MARKER_DIAGRAM_MERMAID = "[[DIAGRAM_MERMAID]]"
MARKER_DIAGRAM_ALT = "[[DIAGRAM_ALT]]"

# Reasoning topic markers
REASONING_TOPIC_MARKERS = [
    "blood relation", "family relation", "relation puzzle",
    "logical reasoning", "verbal reasoning", "seating arrangement", "syllogism",
]

# Exam types supported in the frontend generator
SUPPORTED_EXAM_TYPES = [
    "Technology (FAANG/LeetCode)",
    "UPSC (Civil Services/IAS)",
    "State Groups (Group 1/2/3)",
    "Professional Certifications (AWS/GCP)",
    "Medical (USMLE/NEET)",
    "Finance & Accounting (CFA/CPA)",
    "Law (LSAT/CLAT)",
    "Engineering (GATE/FE)",
]

# Default syllabus topics per exam type
SYLLABUS_MAP = {
    "Technology (FAANG/LeetCode)": "Data Structures, Algorithms, System Design, Time Complexity, OS Fundamentals",
    "UPSC (Civil Services/IAS)": "Indian Polity, Ancient & Modern History, Geography, Economics, International Relations, CSAT",
    "State Groups (Group 1/2/3)": "General Studies, Mental Ability, Disaster Management, Regional History, Current Affairs",
    "Professional Certifications (AWS/GCP)": "Cloud Architecture, Security & Compliance, Compute Services, Storage Solutions, VPC Networking",
    "Medical (USMLE/NEET)": "Human Anatomy, Physiology, Biochemistry, Pathology, Pharmacology, Microbiology",
    "Finance & Accounting (CFA/CPA)": "Financial Reporting, Corporate Finance, Equity Investments, Derivatives, Portfolio Management, Ethics",
    "Law (LSAT/CLAT)": "Logical Reasoning, Reading Comprehension, Legal Reasoning, Constitutional Law, Criminal Law, Torts",
    "Engineering (GATE/FE)": "Engineering Mathematics, Thermodynamics, Fluid Mechanics, Strength of Materials, Control Systems, Circuit Theory",
}
