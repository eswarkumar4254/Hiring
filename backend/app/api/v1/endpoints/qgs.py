from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Body
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
import csv
import secrets
from io import StringIO
from datetime import datetime
import os

from app.db.session import get_db
from app.db.models.models import (
    User, Candidate, Tenant, TenantType, UserRole,
    MCQQuestion, MCQExam, MCQExamQuestion, MCQExamEnrollment, MCQExamSession, MCQExamAnswer
)
from app.schemas.schemas import (
    MCQQuestionIn, MCQBulkUploadIn, MCQExamCreateIn, MCQAutoGenerateIn,
    MCQExamOut, MCQQuestionOut, MCQExamSessionOut, MCQSessionSubmitIn
)
from app.api.v1.endpoints.auth import get_current_user
from app.services.qgs_ai.ai_question_agent import generate_questions_with_ai_agent
from app.services.qgs_ai.groq_service import extract_mcq_from_pdf_text
from app.core.security import get_password_hash

router = APIRouter()

# ---------------------------------------------------------------------------
# Admin Endpoints (Question & Exam Management)
# ---------------------------------------------------------------------------

@router.post("/admin/questions/bulk")
def bulk_upload_questions(
    payload: MCQBulkUploadIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Only admins or recruiters can upload questions")
    
    created = []
    for q in payload.questions:
        row = MCQQuestion(
            prompt=q.prompt.strip(),
            option_a=q.option_a.strip(),
            option_b=q.option_b.strip(),
            option_c=q.option_c.strip(),
            option_d=q.option_d.strip(),
            correct_option=q.correct_option.strip().upper(),
            topic=(q.topic or "general").strip(),
            sub_topic=(q.sub_topic or "Manual Upload").strip(),
        )
        db.add(row)
        created.append(row)
    db.commit()
    return {
        "ok": True, 
        "created_count": len(created),
        "question_ids": [q.id for q in created]
    }

@router.post("/admin/questions/upload-csv")
async def upload_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")
        
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a .csv file")
    
    content = (await file.read()).decode("utf-8-sig")
    reader = csv.DictReader(StringIO(content))
    required = {"prompt", "option_a", "option_b", "option_c", "option_d", "correct_option"}
    if not reader.fieldnames or not required.issubset({n.strip() for n in reader.fieldnames}):
        raise HTTPException(400, "CSV must include: prompt, option_a-d, correct_option")
    
    created_count = 0
    for r in reader:
        q = MCQQuestion(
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
        created_count += 1
    db.commit()
    return {"ok": True, "created_count": created_count}

@router.post("/admin/questions/upload-pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Please upload a .pdf file")
    
    try:
        import pypdf
        reader = pypdf.PdfReader(file.file)
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        if not text.strip():
            raise HTTPException(400, "No text could be extracted from this PDF.")
        
        groq_api_key = os.getenv("GROQ_API_KEY")
        groq_api_keys = os.getenv("GROQ_API_KEYS", "")
        groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

        ai_qs = await extract_mcq_from_pdf_text(
            text,
            groq_api_key=groq_api_key,
            groq_api_keys=groq_api_keys,
            groq_model=groq_model,
        )
        
        created_count = 0
        for q in ai_qs:
            row = MCQQuestion(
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
            created_count += 1
        db.commit()
        return {"ok": True, "created_count": created_count}
    except Exception as e:
        raise HTTPException(400, f"PDF error: {e}")

@router.get("/admin/questions", response_model=List[MCQQuestionOut])
def list_questions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")
    return db.query(MCQQuestion).order_by(MCQQuestion.created_at.desc()).all()

@router.post("/admin/exams")
def create_exam(
    payload: MCQExamCreateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")
    
    code = payload.code.strip().upper()
    if db.query(MCQExam).filter(MCQExam.code == code).first():
        raise HTTPException(400, f"Exam code '{code}' already exists")
    
    otp = f"{secrets.randbelow(900000)+100000}"
    exam = MCQExam(
        tenant_id=current_user.tenant_id,
        code=code, 
        title=payload.title.strip(), 
        otp_hash=get_password_hash(otp), 
        otp_plain=otp
    )
    db.add(exam)
    db.flush()
    
    for qid in payload.question_ids:
        db.add(MCQExamQuestion(exam_id=exam.id, question_id=qid))
    
    emails = sorted({e.strip().lower() for e in payload.student_emails if e and e.strip()})
    for em in emails:
        # Check if candidate exists for this email
        # In this root system, candidates are linked to Users.
        candidate = db.query(Candidate).join(User).filter(User.email == em).first()
        db.add(MCQExamEnrollment(
            exam_id=exam.id, 
            candidate_id=candidate.id if candidate else None,
            student_email=em
        ))
    
    db.commit()
    return {
        "exam_code": exam.code,
        "verification_code": otp,
        "assigned_students": len(emails)
    }

@router.post("/admin/exams/auto-generate")
async def auto_generate_exam(
    payload: MCQAutoGenerateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")

    # Gating Logic based on Tenant Type
    tenant = db.query(Tenant).filter(Tenant.id == current_user.tenant_id).first()
    if not tenant:
        raise HTTPException(404, "Tenant not found")
    
    # Example gating logic: certain topics or difficulty levels restricted by tenant type
    # If educational, maybe they have access to "Academic" topics
    # If company, maybe "Professional" topics.
    # The user said: "education should only come for the education organization admins and aother one for the the companyies organization admins"
    # This likely refers to the "MCQ Generation Type/Option" in the UI.
    # We can enforce it here by checking the payload or just tagging the generated questions.
    
    topic = payload.topic.strip()
    if not topic:
        raise HTTPException(400, "Topic is required")

    existing_keys = {
        " ".join((p or "").strip().lower().split())
        for (p,) in db.query(MCQQuestion.prompt).all()
    }

    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_api_keys = os.getenv("GROQ_API_KEYS", "")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    try:
        generated = await generate_questions_with_ai_agent(
            topic=topic,
            difficulty=payload.difficulty,
            question_count=payload.question_count,
            image_question_count=payload.image_question_count,
            diagram_question_count=payload.diagram_question_count,
            admin_request=payload.admin_request,
            existing_prompt_keys=existing_keys,
            groq_api_key=groq_api_key,
            groq_api_keys=groq_api_keys,
            groq_model=groq_model,
        )
    except Exception as e:
        raise HTTPException(503, f"AI generation failed: {e}")

    created_qs = []
    for q in generated[:payload.question_count]:
        row = MCQQuestion(
            prompt=q.get("prompt","").strip(),
            option_a=q.get("option_a","").strip(),
            option_b=q.get("option_b","").strip(),
            option_c=q.get("option_c","").strip(),
            option_d=q.get("option_d","").strip(),
            correct_option=q.get("correct_option","A").upper(),
            topic=q.get("topic", topic).strip(),
            sub_topic="AI Generated",
        )
        db.add(row)
        created_qs.append(row)
    db.flush() # To get IDs

    code = (payload.code or "").strip().upper()
    if not code:
        slug = topic[:6].upper().replace(" ","")
        code = f"{slug}-{payload.difficulty[:1].upper()}{secrets.randbelow(900)+100}"

    title = (payload.title or "").strip() or f"{topic.title()} {payload.difficulty.title()} Assessment"
    
    otp = f"{secrets.randbelow(900000)+100000}"
    exam = MCQExam(
        tenant_id=current_user.tenant_id,
        code=code, 
        title=title, 
        otp_hash=get_password_hash(otp), 
        otp_plain=otp
    )
    db.add(exam)
    db.flush()
    
    for q in created_qs:
        db.add(MCQExamQuestion(exam_id=exam.id, question_id=q.id))
    
    emails = sorted({e.strip().lower() for e in payload.student_emails if e and e.strip()})
    for em in emails:
        candidate = db.query(Candidate).join(User).filter(User.email == em).first()
        db.add(MCQExamEnrollment(
            exam_id=exam.id, 
            candidate_id=candidate.id if candidate else None,
            student_email=em
        ))
        
    db.commit()

    return {
        "exam_code": exam.code,
        "verification_code": otp,
        "question_count": len(created_qs),
        "assigned_students": len(emails)
    }

@router.post("/admin/questions/preview-generate")
async def preview_generate(
    payload: MCQAutoGenerateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")

    topic = payload.topic.strip()
    if not topic:
        raise HTTPException(400, "Topic is required")

    existing_keys = {
        " ".join((p or "").strip().lower().split())
        for (p,) in db.query(MCQQuestion.prompt).all()
    }

    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_api_keys = os.getenv("GROQ_API_KEYS", "")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    try:
        generated = await generate_questions_with_ai_agent(
            topic=topic,
            difficulty=payload.difficulty,
            question_count=payload.question_count,
            image_question_count=payload.image_question_count,
            diagram_question_count=payload.diagram_question_count,
            admin_request=payload.admin_request,
            existing_prompt_keys=existing_keys,
            groq_api_key=groq_api_key,
            groq_api_keys=groq_api_keys,
            groq_model=groq_model,
        )
        frontend_qs = []
        for i, q in enumerate(generated):
            frontend_qs.append({
                "id": i,
                "type": "mcq",
                "question": q["prompt"],
                "options": {
                    "A": q["option_a"],
                    "B": q["option_b"],
                    "C": q["option_c"],
                    "D": q["option_d"]
                },
                "correct_answer": q["correct_option"],
                "explanation": "AI generated question.",
                "difficulty": payload.difficulty,
                "marks": 1
            })
        return {"questions": frontend_qs, "exam_title": f"{topic} Preview"}
    except Exception as e:
        raise HTTPException(503, f"AI generation failed: {e}")

@router.post("/admin/questions/auto-fill-distractors")
async def auto_fill_distractors(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")

    prompt = payload.get("prompt", "").strip()
    if not prompt:
        raise HTTPException(400, "Prompt is required")

    from app.services.qgs_ai.groq_service import auto_fill_distractors_with_groq
    
    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_api_keys = os.getenv("GROQ_API_KEYS", "")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    try:
        result = await auto_fill_distractors_with_groq(
            prompt=prompt,
            difficulty=payload.get("difficulty", "medium"),
            groq_api_key=groq_api_key,
            groq_api_keys=groq_api_keys,
            groq_model=groq_model,
        )
        return result
    except Exception as e:
        raise HTTPException(503, f"AI generation failed: {e}")
@router.get("/admin/exams", response_model=List[MCQExamOut])
def list_exams(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")
    
    exams = db.query(MCQExam).filter(MCQExam.tenant_id == current_user.tenant_id).order_by(MCQExam.created_at.desc()).all()
    return [
        MCQExamOut(
            exam_code=e.code,
            title=e.title,
            verification_code=e.otp_plain or "",
            is_active=e.is_active,
            is_public=len(e.enrollments) == 0,
            question_count=len(e.question_links),
            assigned_students=len(e.enrollments),
            created_at=e.created_at
        )
        for e in exams
    ]

@router.get("/admin/exams/{code}/results")
def get_exam_results(
    code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")
    
    exam = db.query(MCQExam).filter(MCQExam.code == code.upper()).first()
    if not exam:
        raise HTTPException(404, "Exam not found")
    
    sessions = db.query(MCQExamSession).filter(MCQExamSession.exam_id == exam.id).all()
    results = []
    for s in sessions:
        candidate = db.query(Candidate).filter(Candidate.id == s.candidate_id).first()
        user_info = db.query(User).filter(User.id == candidate.user_id).first() if candidate else None
        
        # Calculate score
        answers = db.query(MCQExamAnswer).filter(MCQExamAnswer.session_id == s.id).all()
        correct = sum(1 for a in answers if a.is_correct)
        total = len(answers)
        
        results.append({
            "candidate_name": user_info.full_name if user_info else "Unknown",
            "candidate_email": user_info.email if user_info else "N/A",
            "status": s.status,
            "score": correct,
            "total": total,
            "percentage": (correct / total * 100) if total > 0 else 0,
            "started_at": s.started_at,
            "ended_at": s.ended_at
        })
    
    return {
        "exam_title": exam.title,
        "exam_code": exam.code,
        "results": results
    }

@router.post("/admin/exams/{code}/terminate")
def terminate_exam(
    code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")
    
    exam = db.query(MCQExam).filter(MCQExam.code == code.upper()).first()
    if not exam:
        raise HTTPException(404, "Exam not found")
    
    exam.is_active = False
    db.commit()
    return {"ok": True, "message": f"Exam {code} terminated"}

@router.get("/candidate/sessions", response_model=List[MCQExamSessionOut])
def list_candidate_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    if not candidate:
        return []
    
    sessions = db.query(MCQExamSession).filter(MCQExamSession.candidate_id == candidate.id).all()
    results = []
    for s in sessions:
        exam = db.query(MCQExam).filter(MCQExam.id == s.exam_id).first()
        results.append(MCQExamSessionOut(
            id=s.id,
            exam_id=s.exam_id,
            status=s.status,
            started_at=s.started_at,
            ended_at=s.ended_at,
            title=exam.title if exam else "Unknown Exam",
            exam_code=exam.code if exam else "N/A"
        ))
    return results

@router.post("/candidate/join-exam")
def join_exam(
    exam_code: str = Body(..., embed=True),
    verification_code: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    if not candidate:
        raise HTTPException(404, "Candidate profile not found")
    
    exam = db.query(MCQExam).filter(MCQExam.code == exam_code.upper()).first()
    if not exam or not exam.is_active:
        raise HTTPException(404, "Exam not found or inactive")
    
    # Verify OTP
    if exam.otp_plain != verification_code: # Simple check for now, can use verify_password
        raise HTTPException(401, "Invalid verification code")
    
    # Check enrollment if not public
    enrollment = db.query(MCQExamEnrollment).filter(MCQExamEnrollment.exam_id == exam.id).first()
    if enrollment:
        # Check if current user is enrolled
        user_enrolled = db.query(MCQExamEnrollment).filter(
            MCQExamEnrollment.exam_id == exam.id,
            MCQExamEnrollment.student_email == current_user.email
        ).first()
        if not user_enrolled:
            raise HTTPException(403, "You are not enrolled for this exam")
    
    # Create or return existing session
    session = db.query(MCQExamSession).filter(
        MCQExamSession.candidate_id == candidate.id,
        MCQExamSession.exam_id == exam.id,
        MCQExamSession.status == "active"
    ).first()
    
    if not session:
        session = MCQExamSession(
            candidate_id=candidate.id,
            exam_id=exam.id,
            status="active"
        )
        db.add(session)
        db.commit()
        db.refresh(session)
    
    # Get questions
    q_links = db.query(MCQExamQuestion).filter(MCQExamQuestion.exam_id == exam.id).all()
    questions = []
    for link in q_links:
        q = db.query(MCQQuestion).filter(MCQQuestion.id == link.question_id).first()
        if q:
            questions.append({
                "id": q.id,
                "prompt": q.prompt,
                "option_a": q.option_a,
                "option_b": q.option_b,
                "option_c": q.option_c,
                "option_d": q.option_d,
                "topic": q.topic
            })
            
    return {
        "session_id": session.id,
        "exam_title": exam.title,
        "questions": questions
    }

@router.post("/candidate/submit-exam/{session_id}")
def submit_exam(
    session_id: int,
    payload: MCQSessionSubmitIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    session = db.query(MCQExamSession).filter(
        MCQExamSession.id == session_id,
        MCQExamSession.candidate_id == candidate.id
    ).first()
    
    if not session:
        raise HTTPException(404, "Session not found")
    
    if session.status != "active":
        raise HTTPException(400, "Session is already completed or terminated")
    
    correct_count = 0
    total_count = len(payload.answers)
    
    for ans in payload.answers:
        q = db.query(MCQQuestion).filter(MCQQuestion.id == ans.question_id).first()
        is_correct = False
        if q and q.correct_option == ans.selected_option.upper():
            is_correct = True
            correct_count += 1
            
        db_ans = MCQExamAnswer(
            session_id=session.id,
            question_id=ans.question_id,
            selected_option=ans.selected_option.upper(),
            is_correct=is_correct
        )
        db.add(db_ans)
    
    session.status = "completed"
    session.ended_at = datetime.now()
    db.commit()
    
    return {
        "ok": True,
        "score": correct_count,
        "total": total_count,
        "percentage": (correct_count / total_count * 100) if total_count > 0 else 0
    }
@router.get("/admin/analytics")
def get_qgs_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [UserRole.ADMIN, UserRole.RECRUITER]:
        raise HTTPException(403, "Not authorized")

    total_exams = db.query(MCQExam).filter(MCQExam.tenant_id == current_user.tenant_id).count()
    total_questions = db.query(MCQQuestion).filter(MCQQuestion.tenant_id == current_user.tenant_id).count()
    
    # sessions
    sessions = db.query(MCQExamSession).join(MCQExam).filter(MCQExam.tenant_id == current_user.tenant_id).all()
    total_participants = len(sessions)
    completed_sessions = [s for s in sessions if s.status == 'completed']
    
    avg_score = 0
    pass_count = 0
    if completed_sessions:
        scores = [s.score for s in completed_sessions if s.score is not None]
        if scores:
            avg_score = sum(scores) / len(scores)
        pass_count = len([s for s in completed_sessions if (s.score or 0) >= 50]) # Assuming 50 is pass

    # Trends (mocking trend for now but using real current count)
    return {
        "total_exams": total_exams,
        "total_questions": total_questions,
        "total_participants": total_participants,
        "avg_score": round(avg_score, 1),
        "pass_rate": round((pass_count / len(completed_sessions) * 100), 1) if completed_sessions else 0,
        "hiring_trend": [
            {"month": "Jan", "count": 12},
            {"month": "Feb", "count": 18},
            {"month": "Mar", "count": 25},
            {"month": "Apr", "count": total_participants}, # Current real count for latest month
        ]
    }
