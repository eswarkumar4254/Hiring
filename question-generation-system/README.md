# Question Generation System

A fully standalone, independently deployable module extracted from the **Proctor360-AI** platform.

This module handles the complete lifecycle of exam question generation, management, and delivery — for both administrators and students.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Directory Structure](#directory-structure)
3. [API Reference](#api-reference)
4. [Admin Flow](#admin-flow)
5. [Student Flow](#student-flow)
6. [AI Generation Flow](#ai-generation-flow)
7. [Frontend Integration](#frontend-integration)
8. [Environment Variables](#environment-variables)
9. [Running Independently](#running-independently)
10. [Dependency Graph](#dependency-graph)
11. [Breaking Changes & Migration](#breaking-changes--migration)
12. [Architecture Improvements](#architecture-improvements)

---

## Architecture Overview

```
┌───────────────────────────────────────────────────────────┐
│               Question Generation System                   │
│                                                           │
│  ┌──────────────┐       ┌──────────────────────────────┐  │
│  │  Admin       │       │  Student                     │  │
│  │  Frontend    │       │  Frontend                    │  │
│  │              │       │                              │  │
│  │ MCQGenerator │       │  ExamPage (question render)  │  │
│  │ ExamManager  │       │  Dashboard                   │  │
│  └──────┬───────┘       └──────────────┬───────────────┘  │
│         │                              │                  │
│  ┌──────▼──────────────────────────────▼──────────────┐   │
│  │            Shared Frontend Layer                    │   │
│  │   MermaidDiagram · examConstants · parsePrompt      │   │
│  └──────────────────────┬──────────────────────────────┘   │
│                         │ HTTP                             │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │            API Gateway  /api/question-generation     │   │
│  │                                                      │   │
│  │  /admin/*         /student/*        /shared/*        │   │
│  └────┬──────────────────────────────────────┬──────────┘   │
│       │                                      │             │
│  ┌────▼────────┐                    ┌────────▼──────────┐  │
│  │ Admin       │                    │ Student           │  │
│  │ Controllers │                    │ Controllers       │  │
│  │ Routes      │                    │ Routes            │  │
│  └────┬────────┘                    └────────┬──────────┘  │
│       │                                      │             │
│  ┌────▼──────────────────────────────────────▼──────────┐  │
│  │              Shared Backend Layer                     │  │
│  │  schemas · validators · constants · models           │  │
│  └────────────────────────────┬──────────────────────────┘  │
│                               │                            │
│  ┌────────────────────────────▼──────────────────────────┐  │
│  │                    AI Layer                           │  │
│  │  ai_question_agent · groq_service · fallback_gen      │  │
│  │  prompt_templates · question_formatter                │  │
│  └───────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────┘
```

---

## Directory Structure

```
question-generation-system/
├── README.md
│
├── backend/
│   ├── ai/
│   │   ├── __init__.py
│   │   ├── ai_question_agent.py      # Primary AI orchestrator
│   │   ├── groq_service.py           # Groq API client
│   │   ├── fallback_generator.py     # Deterministic fallback MCQ generator
│   │   ├── prompt_templates.py       # All LLM prompt templates
│   │   └── question_formatter.py     # Format conversion + visual markers
│   │
│   ├── admin/
│   │   ├── routes/
│   │   │   ├── question_routes.py    # POST /questions/bulk, /upload-csv, /upload-pdf
│   │   │   └── exam_routes.py        # POST /exams, /exams/auto-generate
│   │   ├── controllers/
│   │   │   ├── question_controller.py
│   │   │   └── exam_controller.py
│   │   └── services/                 # (future: caching, analytics)
│   │
│   ├── student/
│   │   ├── routes/
│   │   │   └── exam_routes.py        # GET /available, POST /start, /submit, /answer
│   │   ├── controllers/
│   │   │   └── exam_controller.py
│   │   └── services/
│   │
│   ├── shared/
│   │   ├── schemas/
│   │   │   ├── question.py           # Question DTOs
│   │   │   └── exam.py               # Exam DTOs (admin + student)
│   │   ├── validators/
│   │   │   └── question_validator.py
│   │   ├── constants/
│   │   │   └── question_constants.py
│   │   ├── models/                   # (future: local ORM models)
│   │   ├── middlewares/              # (future: rate limiting, logging)
│   │   └── utils/
│   │
│   └── config/
│       └── settings.py               # Module-specific settings
│
├── frontend/
│   ├── admin/
│   │   ├── components/
│   │   │   └── MCQGenerator.jsx      # Main admin UI component
│   │   ├── hooks/
│   │   │   └── useMCQGenerator.js    # All MCQ generator state + logic
│   │   ├── services/
│   │   │   └── examApi.js            # Admin API service (Axios)
│   │   ├── utils/
│   │   │   └── groqClient.js         # Groq API client + diagram auto-repair
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── store/
│   │   └── styles/
│   │
│   ├── student/
│   │   ├── services/
│   │   │   └── examApi.js            # Student API service (Axios)
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── routes/
│   │   ├── store/
│   │   └── utils/
│   │
│   └── shared/
│       ├── components/
│       │   └── MermaidDiagram.jsx    # Shared diagram renderer
│       ├── constants/
│       │   └── examConstants.js      # Colors, exam types, syllabus map
│       ├── helpers/
│       └── styles/
│
└── docs/
```

---

## API Reference

### Admin Routes

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/question-generation/admin/questions/bulk` | Bulk upload questions |
| `POST` | `/api/question-generation/admin/questions/upload-csv` | Upload questions from CSV |
| `POST` | `/api/question-generation/admin/questions/upload-pdf` | AI-extract questions from PDF |
| `GET`  | `/api/question-generation/admin/questions/` | List all questions |
| `POST` | `/api/question-generation/admin/exams/` | Create exam from question IDs |
| `POST` | `/api/question-generation/admin/exams/auto-generate` | AI-generate questions + create exam |
| `GET`  | `/api/question-generation/admin/exams/` | List all exams |
| `POST` | `/api/question-generation/admin/exams/{code}/terminate` | Terminate an exam |

### Student Routes

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/api/question-generation/student/exams/available` | List available exams |
| `GET`  | `/api/question-generation/student/exams/{code}/questions` | Get exam questions |
| `POST` | `/api/question-generation/student/exams/start` | Start exam session (OTP) |
| `POST` | `/api/question-generation/student/exams/submit/{id}` | Submit exam |
| `POST` | `/api/question-generation/student/exams/answer` | Save answer |
| `GET`  | `/api/question-generation/student/exams/answers/{id}` | Get saved answers |
| `GET`  | `/api/question-generation/student/exams/dashboard` | Student dashboard |

---

## Admin Flow

```
Admin                MCQGenerator UI          Groq API          Backend
  │                       │                      │                │
  │  Select exam type      │                      │                │
  │  Enter topics          │                      │                │
  │──────────────────────>│                      │                │
  │                       │                      │                │
  │  Click Generate       │                      │                │
  │──────────────────────>│                      │                │
  │                       │  POST /chat/completions               │
  │                       │─────────────────────>│                │
  │                       │  JSON questions       │                │
  │                       │<─────────────────────│                │
  │                       │                      │                │
  │                       │ Normalize + validate diagrams         │
  │                       │ Auto-repair loop (up to 4 attempts)   │
  │                       │                      │                │
  │  Review questions     │                      │                │
  │<──────────────────────│                      │                │
  │                       │                      │                │
  │  Set exam code/       │                      │                │
  │  audience + Publish   │                      │                │
  │──────────────────────>│                      │                │
  │                       │  POST /questions/bulk │                │
  │                       │─────────────────────────────────────>│
  │                       │  { question_ids }     │                │
  │                       │<─────────────────────────────────────│
  │                       │                      │                │
  │                       │  POST /exams/         │                │
  │                       │─────────────────────────────────────>│
  │                       │  { exam_code, OTP }   │                │
  │                       │<─────────────────────────────────────│
  │  Exam created + OTP   │                      │                │
  │<──────────────────────│                      │                │
```

---

## Student Flow

```
Student               Student Portal          Backend (QGS)
  │                        │                       │
  │  Login (JWT)            │                       │
  │───────────────────────>│                       │
  │                        │                       │
  │  View available exams  │                       │
  │───────────────────────>│ GET /exams/available  │
  │                        │──────────────────────>│
  │                        │ [{ exam_code, title }]│
  │                        │<──────────────────────│
  │  Select exam + enter OTP│                       │
  │───────────────────────>│ POST /exams/start     │
  │                        │──────────────────────>│
  │                        │ { session_id, status }│
  │                        │<──────────────────────│
  │                        │ GET /exams/{code}/questions
  │                        │──────────────────────>│
  │                        │ [{ id, prompt, options }]
  │                        │<──────────────────────│
  │  Answer questions       │                       │
  │───────────────────────>│ POST /exams/answer    │
  │                        │──────────────────────>│
  │  Submit exam            │                       │
  │───────────────────────>│ POST /exams/submit/{id}│
  │                        │──────────────────────>│
  │  View score + report   │ { score_percent, ... } │
  │<───────────────────────│<──────────────────────│
```

---

## AI Generation Flow

```
Admin Request
     │
     ▼
generate_questions_with_ai_agent(topic, difficulty, count, ...)
     │
     ├─── Groq API key configured? ───No──► ValueError (configure GROQ_API_KEY)
     │
     ▼ Yes
_collect_groq_candidates(...)
     │  Up to 6 prompt variations × batch_count questions
     │
     ├─── generate_mcq_set_with_groq() ×N attempts
     │         ├── build prompt from prompt_templates.py
     │         ├── POST to api.groq.com/openai/v1/chat/completions
     │         ├── extract_json_from_response()
     │         └── normalize_flat_question() per item
     │
     ▼ candidates pool built
Quality filter: _is_high_quality_question()
     │  - min prompt length
     │  - scenario marker presence
     │  - option diversity
     │  - quality dimension count
     │
     ├─── Enough high-quality? ──────Yes──► apply_visual_markers() → return
     │
     ├─── Backup pool (lower quality but unique) → top-up
     │
     └─── Still not enough? ────────────► ValueError (retry with specific request)
                                    OR
     ▼ Groq returned nothing
generate_mcq_set() [deterministic fallback]
     │  - Algebra / TSD / Generic workplace / Reasoning templates
     └─── apply_visual_markers() → return
```

---

## Frontend Integration

### Admin

```jsx
// In your admin dashboard:
import MCQGenerator from "./question-generation-system/frontend/admin/components/MCQGenerator";
import { setAdminAuthToken } from "./question-generation-system/frontend/admin/services/examApi";

// After login:
setAdminAuthToken(adminJwtToken);

// Render:
<MCQGenerator
  onExamPublished={() => refetchExamList()}
  students={verifiedStudentList}
/>
```

### Student

```js
import { setStudentAuthToken, getAvailableExams, startExam, saveAnswer, submitExam }
  from "./question-generation-system/frontend/student/services/examApi";

// After student login:
setStudentAuthToken(studentJwtToken);

// Usage:
const exams = await getAvailableExams();
const session = await startExam({ exam_code, verification_code, live_image_base64 });
await saveAnswer({ session_id, question_id, selected_option: "B" });
const result = await submitExam(session.session_id);
```

---

## Environment Variables

### Backend `.env`

```dotenv
# Required for AI generation
GROQ_API_KEY=gsk_...
GROQ_API_KEYS=gsk_key1,gsk_key2     # Optional key pool for rotation
GROQ_MODEL=llama-3.3-70b-versatile

# Database (same as main app)
DATABASE_URL=sqlite:///./proctor.db

# JWT (same as main app)
JWT_SECRET=your_jwt_secret

# CORS
CORS_ALLOW_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Frontend `.env`

```dotenv
# API backend URL
VITE_API_BASE_URL=http://localhost:8000

# Groq keys (for direct browser-to-Groq calls from MCQGenerator)
VITE_GROQ_API_KEY=gsk_...
VITE_GROQ_API_KEYS=gsk_key1,gsk_key2
```

---

## Running Independently

### Backend (as a FastAPI sub-application)

```python
# In your main FastAPI app:
from fastapi import FastAPI
from question_generation_system.backend.admin.routes import question_routes, exam_routes as admin_exam_routes
from question_generation_system.backend.student.routes import exam_routes as student_exam_routes

app = FastAPI()

# Mount admin routes
app.include_router(
    question_routes.router,
    prefix="/api/question-generation/admin",
    dependencies=[Depends(get_current_admin)],
)
app.include_router(
    admin_exam_routes.router,
    prefix="/api/question-generation/admin",
    dependencies=[Depends(get_current_admin)],
)

# Mount student routes
app.include_router(
    student_exam_routes.router,
    prefix="/api/question-generation/student",
    dependencies=[Depends(get_current_student)],
)
```

### Frontend

The admin `MCQGenerator` component is a drop-in replacement for the original:

```jsx
// Old:
import MCQGenerator from "../components/MCQGenerator";

// New (standalone module):
import MCQGenerator from "../../question-generation-system/frontend/admin/components/MCQGenerator";
```

---

## Dependency Graph

```
backend/ai/ai_question_agent.py
    ├── backend/ai/fallback_generator.py
    ├── backend/ai/groq_service.py
    │       ├── backend/ai/prompt_templates.py
    │       └── backend/ai/question_formatter.py
    └── backend/ai/question_formatter.py

backend/admin/controllers/exam_controller.py
    ├── backend/ai/ai_question_agent.py
    ├── backend/shared/schemas/exam.py
    └── backend/shared/validators/question_validator.py

backend/admin/routes/exam_routes.py
    └── backend/admin/controllers/exam_controller.py

frontend/admin/components/MCQGenerator.jsx
    ├── frontend/admin/hooks/useMCQGenerator.js
    │       ├── frontend/admin/services/examApi.js
    │       ├── frontend/admin/utils/groqClient.js
    │       └── frontend/shared/constants/examConstants.js
    └── frontend/shared/components/MermaidDiagram.jsx

frontend/student/services/examApi.js
    (no internal deps — pure HTTP client)
```

---

## Breaking Changes & Migration

### Backend

| Old import | New import |
|------------|------------|
| `from app.services.ai_question_agent import generate_questions_with_ai_agent` | `from question_generation_system.backend.ai import generate_questions_with_ai_agent` |
| `from app.services.groq_exam_generator import generate_mcq_set_with_groq` | `from question_generation_system.backend.ai import generate_mcq_set_with_groq` |
| `from app.services.exam_generator import generate_mcq_set` | `from question_generation_system.backend.ai import generate_mcq_set` |

> **Note:** The original files are **not deleted**. The main app continues to work unchanged.

### Route Changes

| Old route | New route |
|-----------|-----------|
| `POST /api/v1/admin/exams/auto-generate` | `POST /api/question-generation/admin/exams/auto-generate` |
| `POST /api/v1/admin/questions/bulk` | `POST /api/question-generation/admin/questions/bulk` |
| `GET /api/v1/exam/available` | `GET /api/question-generation/student/exams/available` |

**Backward compatibility:** The original routes remain active in the main app. The new module routes are additive.

### Function Signature Changes

`generate_questions_with_ai_agent` now accepts explicit `groq_api_key`, `groq_api_keys`, and `groq_model` parameters instead of reading from `settings` directly. This enables standalone use without the main app config.

---

## Architecture Improvements Made

1. **Separation of concerns** — Routes, controllers, and services are distinct layers.
2. **Centralized prompts** — All LLM prompts live in `prompt_templates.py`.
3. **Shared formatter** — `question_formatter.py` handles all visual marker + format conversion logic.
4. **Dependency injection** — Groq config is injected, not read from a global singleton.
5. **Custom hook** — `useMCQGenerator.js` extracts all state from the UI component.
6. **Shared constants** — `examConstants.js` is the single source of truth for colors, exam types, and syllabus maps.
7. **Shared component** — `MermaidDiagram.jsx` is reused by both admin and student frontends.
8. **Clean validators** — All validation logic is collected in one file.

---

## Cleanup Suggestions

After validating this module works independently:

1. Delete duplicate `generate_mcq_set` logic from `app/services/exam_generator.py` (keep as thin wrapper).
2. Remove redundant Mermaid initialization from `app/components/MCQGenerator.jsx` (use shared component).
3. Consolidate the two `_is_reasoning_topic` definitions (in `ai_question_agent.py` and `groq_exam_generator.py`) — already unified in this module.
4. Move `SYLLABUS_MAP` from `MCQGenerator.jsx` inline code to the shared constants (already done here).
5. Replace direct `api.post("/admin/questions/bulk")` calls in the frontend with the typed `bulkUploadQuestions()` service function.
