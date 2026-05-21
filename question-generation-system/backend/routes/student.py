"""
routes/student.py — Student exam routes (standalone)
"""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session

from core.deps import get_current_student
from core.security import verify_password
from db.database import get_db
from db.models import Exam, ExamAnswer, ExamEnrollment, ExamQuestion, ExamSession, Question, Student

router = APIRouter(prefix="/student", tags=["student"])


# ─────────────────────────────── Helpers ─────────────────────────────────────

def _is_allowed(exam: Exam, student: Student) -> bool:
    if not exam.enrollments:
        return True  # public exam
    return any(e.student_id == student.id or e.student_email == student.email for e in exam.enrollments)


def _score(db: Session, session: ExamSession) -> tuple[int, int, float]:
    exam = db.query(Exam).filter(Exam.id == session.exam_id).first()
    total = len(exam.question_links) if exam else 0
    correct = db.query(ExamAnswer).filter(
        ExamAnswer.session_id == session.id,
        ExamAnswer.is_correct.is_(True),
    ).count()
    pct = round((correct / total) * 100, 2) if total else 0.0
    return correct, total, pct


# ─────────────────────────────── Routes ──────────────────────────────────────

@router.get("/exams/available")
def available_exams(
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    exams = db.query(Exam).filter(Exam.is_active.is_(True)).order_by(Exam.created_at.desc()).all()
    return [
        {
            "exam_code": e.code,
            "title": e.title,
            "question_count": len(e.question_links),
            "is_public": len(e.enrollments) == 0,
        }
        for e in exams
        if _is_allowed(e, student)
    ]


@router.get("/exams/{exam_code}/questions")
def exam_questions(
    exam_code: str,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    exam = db.query(Exam).filter(Exam.code == exam_code.upper(), Exam.is_active.is_(True)).first()
    if not exam:
        raise HTTPException(404, "Exam not found")
    if not _is_allowed(exam, student):
        raise HTTPException(403, "You are not assigned to this exam")
    links = (
        db.query(Question)
        .join(ExamQuestion, ExamQuestion.question_id == Question.id)
        .filter(ExamQuestion.exam_id == exam.id)
        .all()
    )
    return [
        {
            "id": q.id,
            "prompt": q.prompt,
            "options": [q.option_a, q.option_b, q.option_c, q.option_d],
        }
        for q in links
    ]


class StartExamIn(BaseModel):
    exam_code: str
    verification_code: str
    device_fingerprint: Optional[str] = None


@router.post("/exams/start")
def start_exam(
    payload: StartExamIn,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    exam = db.query(Exam).filter(Exam.code == payload.exam_code.upper()).first()
    if not exam:
        raise HTTPException(404, "Exam not found")
    if not exam.is_active:
        raise HTTPException(403, "This exam is no longer active")
    if not _is_allowed(exam, student):
        raise HTTPException(403, "You are not assigned to this exam")
    if not verify_password(payload.verification_code, exam.otp_hash):
        raise HTTPException(403, "Invalid verification code (OTP)")

    session = ExamSession(
        student_id=student.id,
        exam_id=exam.id,
        status="active",
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session.id, "status": session.status}


@router.post("/exams/submit/{session_id}")
def submit_exam(
    session_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    session = db.query(ExamSession).filter(
        ExamSession.id == session_id,
        ExamSession.student_id == student.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")
    if session.status == "active":
        session.status = "submitted"
    session.ended_at = datetime.utcnow()
    db.commit()
    correct, total, pct = _score(db, session)
    return {"ok": True, "status": session.status, "correct_answers": correct, "total_questions": total, "score_percent": pct}


class AnswerIn(BaseModel):
    session_id: int
    question_id: int
    selected_option: str = Field(pattern="^[ABCDabcd]$")


@router.post("/exams/answer")
def save_answer(
    payload: AnswerIn,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    session = db.query(ExamSession).filter(
        ExamSession.id == payload.session_id,
        ExamSession.student_id == student.id,
        ExamSession.status == "active",
    ).first()
    if not session:
        raise HTTPException(404, "Active session not found")
    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise HTTPException(404, "Question not found")

    selected = payload.selected_option.upper()
    ans = db.query(ExamAnswer).filter(
        ExamAnswer.session_id == session.id,
        ExamAnswer.question_id == payload.question_id,
    ).first()
    if ans:
        ans.selected_option = selected
        ans.is_correct = selected == q.correct_option
    else:
        ans = ExamAnswer(
            session_id=session.id,
            question_id=payload.question_id,
            selected_option=selected,
            is_correct=selected == q.correct_option,
        )
        db.add(ans)
    db.commit()
    count = db.query(ExamAnswer).filter(ExamAnswer.session_id == session.id).count()
    return {"ok": True, "answered_count": count}


@router.get("/exams/answers/{session_id}")
def get_answers(
    session_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    session = db.query(ExamSession).filter(
        ExamSession.id == session_id,
        ExamSession.student_id == student.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")
    return {
        "session_id": session.id,
        "answers": {a.question_id: a.selected_option for a in session.answers},
    }


@router.get("/exams/dashboard")
def dashboard(
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    all_exams = db.query(Exam).filter(Exam.is_active.is_(True)).all()
    sessions = (
        db.query(ExamSession)
        .filter(ExamSession.student_id == student.id)
        .order_by(ExamSession.started_at.desc())
        .all()
    )
    attempted_codes = {s.exam_id for s in sessions}

    assigned = [
        {
            "exam_code": e.code,
            "title": e.title,
            "question_count": len(e.question_links),
            "has_attempt": e.id in attempted_codes,
            "is_public": len(e.enrollments) == 0,
        }
        for e in all_exams
        if _is_allowed(e, student)
    ]

    attempted = []
    for s in sessions:
        exam = db.query(Exam).filter(Exam.id == s.exam_id).first()
        c, t, p = _score(db, s)
        attempted.append({
            "session_id": s.id,
            "exam_code": exam.code if exam else "",
            "title": exam.title if exam else "",
            "status": s.status,
            "started_at": s.started_at.isoformat(),
            "ended_at": s.ended_at.isoformat() if s.ended_at else None,
            "correct_answers": c,
            "total_questions": t,
            "score_percent": p,
        })

    return {"assigned_exams": assigned, "attempted_exams": attempted}
