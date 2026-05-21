"""
student/controllers/exam_controller.py
=======================================
Business logic for student exam access, session management, and answer handling.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy.orm import Session

from ...shared.schemas.exam import (
    AnswerSaveRequest,
    StartExamRequest,
)


def _get_models():
    from app.models.entities import (  # noqa: WPS433
        Exam, ExamAnswer, ExamEnrollment, ExamQuestion, ExamSession, Question,
    )
    return Exam, ExamAnswer, ExamEnrollment, ExamQuestion, ExamSession, Question


def _get_security():
    from app.core.security import verify_password  # noqa: WPS433
    return verify_password


def _is_exam_public(exam) -> bool:
    return len(exam.enrollments) == 0


def _is_student_allowed(exam, student_email: str) -> bool:
    if _is_exam_public(exam):
        return True
    return any(e.student_email == student_email for e in exam.enrollments)


def _compute_result(db: Session, session) -> tuple[int, int, float]:
    Exam, ExamAnswer, *_ = _get_models()
    exam = db.query(Exam).filter(Exam.code == session.exam_code).first()
    if not exam:
        return 0, 0, 0.0
    total = len(exam.question_links)
    correct = db.query(ExamAnswer).filter(
        ExamAnswer.session_id == session.id,
        ExamAnswer.is_correct.is_(True),
    ).count()
    percent = round((correct / total) * 100, 2) if total else 0.0
    return correct, total, percent


# ---------------------------------------------------------------------------
# Controller functions
# ---------------------------------------------------------------------------

def get_available_exams(db: Session, student_email: str = "") -> list[dict]:
    Exam, *_ = _get_models()
    rows = db.query(Exam).filter(Exam.is_active.is_(True)).order_by(Exam.created_at.desc()).all()
    return [
        {
            "exam_code": e.code,
            "title": e.title,
            "question_count": len(e.question_links),
            "is_public": _is_exam_public(e),
        }
        for e in rows
        if not student_email or _is_student_allowed(e, student_email)
    ]


def get_exam_questions(db: Session, exam_code: str, student_email: str = "") -> list[dict]:
    Exam, _, _, ExamQuestion, _, Question = _get_models()
    exam = db.query(Exam).filter(Exam.code == exam_code.strip().upper(), Exam.is_active.is_(True)).first()
    if not exam:
        raise LookupError("Assessment not found")
    if student_email and not _is_student_allowed(exam, student_email):
        raise PermissionError("You are not assigned to this exam")

    links = (
        db.query(ExamQuestion, Question)
        .join(Question, Question.id == ExamQuestion.question_id)
        .filter(ExamQuestion.exam_id == exam.id)
        .all()
    )
    return [
        {
            "id": q.id,
            "prompt": q.prompt,
            "options": [q.option_a, q.option_b, q.option_c, q.option_d],
        }
        for _, q in links
    ]


async def start_exam_session(db: Session, payload: StartExamRequest, student=None) -> dict:
    Exam, _, _, _, ExamSession, _ = _get_models()
    verify_password = _get_security()

    exam = db.query(Exam).filter(Exam.code == payload.exam_code.upper()).first()
    if not exam:
        raise LookupError("Exam target not found")
    if student and not _is_student_allowed(exam, student.email):
        raise PermissionError("You are not assigned to this exam")
    if not verify_password(payload.verification_code, exam.otp_hash):
        raise PermissionError("Neural Validation OTP Mismatch")

    session = ExamSession(
        student_id=student.id if student else 0,
        exam_code=payload.exam_code.upper(),
        device_fingerprint=payload.device_fingerprint or "demo_terminal",
        registered_face_image=payload.live_image_base64,
        registered_id_image=payload.live_id_image_base64,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "session_id": session.id,
        "status": session.status,
        "risk_score": session.risk_score,
    }


async def submit_exam_session(db: Session, session_id: int, student=None) -> dict:
    _, _, _, _, ExamSession, _ = _get_models()
    query = db.query(ExamSession).filter(ExamSession.id == session_id)
    if student:
        query = query.filter(ExamSession.student_id == student.id)
    session = query.first()

    if not session:
        raise LookupError("Terminal Session Missing")

    if session.status == "active":
        session.status = "submitted"
    session.ended_at = datetime.utcnow()
    db.commit()

    correct, total, percent = _compute_result(db, session)
    return {
        "ok": True,
        "status": session.status,
        "correct_answers": correct,
        "total_questions": total,
        "score_percent": percent,
    }


def save_student_answer(db: Session, payload: AnswerSaveRequest, student=None) -> dict:
    _, ExamAnswer, _, _, ExamSession, Question = _get_models()
    query = db.query(ExamSession).filter(ExamSession.id == payload.session_id)
    if student:
        query = query.filter(ExamSession.student_id == student.id)
    session = query.first()

    if not session:
        return {"ok": False, "answered_count": 0}

    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise LookupError("Question not found")

    ans = db.query(ExamAnswer).filter(
        ExamAnswer.session_id == session.id,
        ExamAnswer.question_id == payload.question_id,
    ).first()

    selected = payload.selected_option.upper()
    if not ans:
        ans = ExamAnswer(
            session_id=session.id,
            question_id=payload.question_id,
            selected_option=selected,
            is_correct=(selected == q.correct_option),
        )
        db.add(ans)
    else:
        ans.selected_option = selected
        ans.is_correct = selected == q.correct_option

    db.commit()
    answered_count = db.query(ExamAnswer).filter(ExamAnswer.session_id == session.id).count()
    return {"ok": True, "answered_count": answered_count}


def get_session_answers(db: Session, session_id: int, student=None) -> dict:
    _, _, _, _, ExamSession, _ = _get_models()
    query = db.query(ExamSession).filter(ExamSession.id == session_id)
    if student:
        query = query.filter(ExamSession.student_id == student.id)
    session = query.first()

    if not session:
        raise LookupError("Session not found")

    return {
        "session_id": session.id,
        "answers": {a.question_id: a.selected_option for a in session.answers},
    }


def get_student_dashboard(db: Session, student=None) -> dict:
    Exam, _, _, _, ExamSession, _ = _get_models()
    student_id = student.id if student else None

    exams = db.query(Exam).filter(Exam.is_active.is_(True)).all()
    sessions = (
        db.query(ExamSession)
        .filter(ExamSession.student_id == student_id)
        .order_by(ExamSession.started_at.desc())
        .all()
        if student_id else []
    )
    student_email = student.email if student else ""
    attempted_codes = {s.exam_code for s in sessions}

    assigned = [
        {
            "exam_code": e.code,
            "title": e.title,
            "question_count": len(e.question_links),
            "has_attempt": e.code in attempted_codes,
            "is_public": _is_exam_public(e),
        }
        for e in exams
        if not student_email or _is_student_allowed(e, student_email)
    ]

    attempted = []
    for s in sessions:
        exam = db.query(Exam).filter(Exam.code == s.exam_code).first()
        c, t, p = _compute_result(db, s)
        attempted.append({
            "session_id": s.id,
            "exam_code": s.exam_code,
            "title": exam.title if exam else s.exam_code,
            "status": s.status,
            "started_at": s.started_at.isoformat(),
            "ended_at": s.ended_at.isoformat() if s.ended_at else None,
            "correct_answers": c,
            "total_questions": t,
            "score_percent": p,
        })

    return {"assigned_exams": assigned, "attempted_exams": attempted}
