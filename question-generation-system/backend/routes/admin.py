"""
routes/admin.py — Admin routes: question bank + exam management (standalone)
"""
from __future__ import annotations

import csv
import secrets
from io import StringIO
from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from core.deps import get_current_admin
from core.security import hash_password
from db.database import get_db
from db.models import Admin, Exam, ExamEnrollment, ExamQuestion, ExamSession, Question
from config.settings import get_settings

router = APIRouter(prefix="/admin", tags=["admin"])
settings = get_settings()


# ─────────────────────────────── Schemas ─────────────────────────────────────

class QuestionIn(BaseModel):
    prompt: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str = Field(pattern="^[ABCDabcd]$")
    topic: str = "general"
    sub_topic: str = "general"


class BulkUploadIn(BaseModel):
    questions: list[QuestionIn]


class ExamCreateIn(BaseModel):
    code: str
    title: str
    question_ids: list[int]
    student_emails: list[str] = Field(default_factory=list)


class AutoGenerateIn(BaseModel):
    topic: str
    difficulty: str = "medium"
    question_count: int = Field(ge=1, le=50)
    image_question_count: int = Field(default=0, ge=0, le=20)
    diagram_question_count: int = Field(default=0, ge=0, le=20)
    admin_request: Optional[str] = None
    code: Optional[str] = None
    title: Optional[str] = None
    student_emails: list[str] = Field(default_factory=list)


# ─────────────────────────────── Questions ───────────────────────────────────

@router.post("/questions/bulk")
def bulk_upload_questions(
    payload: BulkUploadIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    created = []
    for q in payload.questions:
        row = Question(
            prompt=q.prompt.strip(),
            option_a=q.option_a.strip(),
            option_b=q.option_b.strip(),
            option_c=q.option_c.strip(),
            option_d=q.option_d.strip(),
            correct_option=q.correct_option.strip().upper(),
            topic=(q.topic or "general").strip(),
            sub_topic=(q.sub_topic or "AI Generated").strip(),
        )
        db.add(row)
        created.append(row)
    db.commit()
    for r in created:
        db.refresh(r)
    return {"ok": True, "created_count": len(created), "question_ids": [r.id for r in created]}


@router.post("/questions/upload-csv")
async def upload_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a .csv file")
    content = (await file.read()).decode("utf-8-sig")
    reader = csv.DictReader(StringIO(content))
    required = {"prompt", "option_a", "option_b", "option_c", "option_d", "correct_option"}
    if not reader.fieldnames or not required.issubset({n.strip() for n in reader.fieldnames}):
        raise HTTPException(400, "CSV must include: prompt, option_a-d, correct_option")
    rows = list(reader)
    if not rows:
        raise HTTPException(400, "CSV has no data rows")

    created = []
    for r in rows:
        q = Question(
            prompt=(r.get("prompt") or "").strip(),
            option_a=(r.get("option_a") or "").strip(),
            option_b=(r.get("option_b") or "").strip(),
            option_c=(r.get("option_c") or "").strip(),
            option_d=(r.get("option_d") or "").strip(),
            correct_option=(r.get("correct_option") or "A").strip().upper(),
            topic=(r.get("topic") or "general").strip(),
            sub_topic=file.filename,
        )
        db.add(q)
        created.append(q)
    db.commit()
    for q in created:
        db.refresh(q)
    return {"ok": True, "created_count": len(created), "question_ids": [q.id for q in created]}


@router.post("/questions/upload-pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Please upload a .pdf file")
    try:
        import pypdf
        from ai.groq_service import extract_mcq_from_pdf_text
        reader = pypdf.PdfReader(file.file)
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        if not text.strip():
            raise HTTPException(400, "No text could be extracted from this PDF.")
        ai_qs = await extract_mcq_from_pdf_text(
            text,
            groq_api_key=settings.groq_api_key,
            groq_api_keys=settings.groq_api_keys,
            groq_model=settings.groq_model,
        )
        if not ai_qs:
            raise HTTPException(400, "Could not parse valid MCQs from the PDF.")
        created = []
        for q in ai_qs:
            row = Question(
                prompt=q.get("prompt","").strip(),
                option_a=q.get("option_a","").strip(),
                option_b=q.get("option_b","").strip(),
                option_c=q.get("option_c","").strip(),
                option_d=q.get("option_d","").strip(),
                correct_option=q.get("correct_option","A").upper(),
                topic=q.get("topic","general"),
                sub_topic=file.filename,
            )
            db.add(row)
            created.append(row)
        db.commit()
        for r in created:
            db.refresh(r)
        return {"ok": True, "created_count": len(created), "question_ids": [r.id for r in created]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, f"PDF error: {e}")


@router.get("/questions")
def list_questions(
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    qs = db.query(Question).order_by(Question.created_at.desc()).all()
    return [
        {
            "id": q.id,
            "prompt": q.prompt,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "topic": q.topic,
            "sub_topic": q.sub_topic,
            "correct_option": q.correct_option,
        }
        for q in qs
    ]



# ─────────────────────────────── Exams ───────────────────────────────────────

def _make_exam(db, code, title, question_ids, student_emails):
    code = code.strip().upper()
    if db.query(Exam).filter(Exam.code == code).first():
        raise HTTPException(400, f"Exam code '{code}' already exists")
    otp = f"{secrets.randbelow(900000)+100000}"
    exam = Exam(code=code, title=title.strip(), otp_hash=hash_password(otp), otp_plain=otp)
    db.add(exam)
    db.flush()
    for qid in question_ids:
        db.add(ExamQuestion(exam_id=exam.id, question_id=qid))
    emails = sorted({e.strip().lower() for e in student_emails if e and e.strip()})
    for em in emails:
        db.add(ExamEnrollment(exam_id=exam.id, student_email=em))
    db.commit()
    return exam, otp, emails


@router.post("/exams")
def create_exam(
    payload: ExamCreateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    if not payload.question_ids:
        raise HTTPException(400, "Select at least one question")
    qs = db.query(Question).filter(Question.id.in_(payload.question_ids)).all()
    if len(qs) != len(set(payload.question_ids)):
        raise HTTPException(400, "Some question IDs not found")
    exam, otp, emails = _make_exam(db, payload.code, payload.title, payload.question_ids, payload.student_emails)
    return {
        "exam_code": exam.code,
        "title": exam.title,
        "verification_code": otp,
        "question_count": len(payload.question_ids),
        "assigned_students": len(emails),
        "is_public": len(emails) == 0,
    }


@router.post("/exams/auto-generate")
async def auto_generate_exam(
    payload: AutoGenerateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    from ai.ai_question_agent import generate_questions_with_ai_agent

    topic = payload.topic.strip()
    if not topic:
        raise HTTPException(400, "Topic is required")

    existing_keys = {
        " ".join((p or "").strip().lower().split())
        for (p,) in db.query(Question.prompt).all()
    }

    try:
        generated = await generate_questions_with_ai_agent(
            topic=topic,
            difficulty=payload.difficulty,
            question_count=payload.question_count,
            image_question_count=payload.image_question_count,
            diagram_question_count=payload.diagram_question_count,
            admin_request=payload.admin_request,
            existing_prompt_keys=existing_keys,
            groq_api_key=settings.groq_api_key,
            groq_api_keys=settings.groq_api_keys,
            groq_model=settings.groq_model,
        )
    except Exception as e:
        raise HTTPException(503, f"AI generation failed: {e}")

    created_qs = []
    for q in generated[:payload.question_count]:
        row = Question(
            prompt=q.get("prompt","").strip(),
            option_a=q.get("option_a","").strip(),
            option_b=q.get("option_b","").strip(),
            option_c=q.get("option_c","").strip(),
            option_d=q.get("option_d","").strip(),
            correct_option=q.get("correct_option","A").upper(),
            topic=q.get("topic", topic).strip(),
        )
        db.add(row)
        created_qs.append(row)

    code = (payload.code or "").strip().upper()
    if not code:
        slug = topic[:6].upper().replace(" ","")
        code = f"{slug}-{payload.difficulty[:1].upper()}{secrets.randbelow(900)+100}"

    title = (payload.title or "").strip() or f"{topic.title()} {payload.difficulty.title()} Assessment"
    exam, otp, emails = _make_exam(db, code, title, [q.id for q in created_qs], payload.student_emails)

    return {
        "exam_code": exam.code,
        "title": exam.title,
        "verification_code": otp,
        "question_count": len(created_qs),
        "assigned_students": len(emails),
        "is_public": len(emails) == 0,
        "topic": topic,
        "difficulty": payload.difficulty,
        "generated_question_ids": [q.id for q in created_qs],
    }


@router.get("/exams")
def list_exams(
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    exams = db.query(Exam).order_by(Exam.created_at.desc()).all()
    return [
        {
            "exam_code": e.code,
            "title": e.title,
            "verification_code": e.otp_plain or "",
            "is_active": e.is_active,
            "is_public": len(e.enrollments) == 0,
            "question_count": len(e.question_links),
            "assigned_students": len(e.enrollments),
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in exams
    ]


@router.post("/exams/{exam_code}/terminate")
def terminate_exam(
    exam_code: str,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
):
    exam = db.query(Exam).filter(Exam.code == exam_code.upper()).first()
    if not exam:
        raise HTTPException(404, f"Exam '{exam_code}' not found")
    exam.is_active = False
    active = db.query(ExamSession).filter(
        ExamSession.exam_id == exam.id,
        ExamSession.status.in_(["active","paused"]),
    ).all()
    for s in active:
        s.status = "terminated"
        s.ended_at = datetime.utcnow()
    db.commit()
    return {"ok": True, "exam_code": exam.code, "terminated_sessions": len(active)}
