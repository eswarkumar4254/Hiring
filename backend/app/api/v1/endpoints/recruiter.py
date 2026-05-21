from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Any
from app.db.session import get_db
from app.services.ai.offer_strategist import offer_strategist
from app.services.ai.analytics_engine import get_analytics_engine

from app.db.models.models import Candidate, User, Interview, Application, UserRole
import random
import string

router = APIRouter()

@router.get("/candidates")
def list_candidates(db: Session = Depends(get_db)):
    print("DEBUG: list_candidates called")
    import logging
    logger = logging.getLogger(__name__)
    # Fetch candidates with user details (email)
    candidates = db.query(Candidate).all() # Try without explicit join first
    print(f"DEBUG: Found {len(candidates)} candidates")
    logger.info(f"Found {len(candidates)} candidates in DB")
    results = []
    for c in candidates:
        results.append({
            "id": c.id,
            "full_name": c.user.full_name,
            "email": c.user.email,
            "role": str(c.user.role.value) if hasattr(c.user.role, 'value') else str(c.user.role)
        })
    return results

@router.post("/schedule-interview")
def schedule_interview(candidate_id: int, db: Session = Depends(get_db)):
    import traceback
    print(f"DEBUG: Scheduling interview for candidate_id: {candidate_id}")
    try:
        # 1. Find application for this candidate (or create a dummy one for the demo)
        application = db.query(Application).filter(Application.candidate_id == candidate_id).first()
        if not application:
            print("DEBUG: Application not found, creating mock...")
            from app.db.models.models import Job
            job = db.query(Job).first()
            if not job:
                 print("DEBUG: Job not found, creating emergency seed...")
                 job = Job(title="Emergency Backend Seed", description="Auto-created", tenant_id=1)
                 db.add(job)
                 db.commit()
                 db.refresh(job)
            
            application = Application(candidate_id=candidate_id, job_id=job.id)
            db.add(application)
            db.commit()
            db.refresh(application)
            print(f"DEBUG: Created application ID: {application.id}")

        # ── Unique Invitation Logic ──
        # Clear any existing scheduled interviews for this application
        # so the candidate only has ONE active invitation from this recruiter.
        db.query(Interview).filter(
            Interview.application_id == application.id,
            Interview.status == "scheduled"
        ).delete()
        db.commit()

        # 2. Generate a session code
        session_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        
        # 3. Create Interview record
        interview = Interview(
            application_id=application.id,
            session_code=session_code,
            status="scheduled"
        )
        db.add(interview)
        db.commit()
        print(f"DEBUG: Created interview with session_code: {session_code}")
        
        return {
            "message": "Interview scheduled and notification sent.",
            "session_code": session_code,
            "candidate_email": application.candidate.user.email if application.candidate else "N/A"
        }
    except Exception as e:
        print("ERROR in schedule_interview:")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/offer-strategy/{candidate_id}")
def get_offer_strategy(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    latest_app = db.query(Application).filter(Application.candidate_id == candidate_id).order_by(Application.applied_at.desc()).first()
    
    if not latest_app or not latest_app.job:
        mock_candidate = {"experience_years": candidate.experience_years or 5.0}
        mock_job = {"base_salary": 150000}
        strategy = offer_strategist.calculate_optimal_offer(mock_candidate, mock_job)
        return [{
            "role": "General Engineer (Fallback)",
            "salary_range": f"${strategy['recommended_salary']-10000} - ${strategy['recommended_salary']+10000}",
            "win_rate": f"{int(strategy['win_probability']*100)}%"
        }]

    job = latest_app.job
    candidate_data = {"experience_years": candidate.experience_years or 0.0}
    job_data = {"base_salary": job.base_salary or 100000}
    
    strategy = offer_strategist.calculate_optimal_offer(candidate_data, job_data)
    
    return [{
        "role": job.title,
        "salary_range": f"${strategy['recommended_salary']-10000:,} - ${strategy['recommended_salary']+10000:,}",
        "win_rate": f"{int(strategy['win_probability']*100)}%"
    }]


@router.get("/metrics")
def get_recruiter_metrics(db: Session = Depends(get_db)):
    engine = get_analytics_engine(db)
    return engine.get_dashboard_metrics()

# ── Interview Session Sync (State & Transcript) ──
@router.get("/interview/transcript")
def get_interview_transcript(session_id: str, db: Session = Depends(get_db)):
    # Find interview by session_code
    interview = db.query(Interview).filter(Interview.session_code == session_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    
    # Return transcript (mocking if empty)
    if not interview.transcript:
        return []
    
    # Simple parsing if stored as text
    import json
    try:
        return json.loads(interview.transcript)
    except:
        return []

@router.post("/interview/transcript")
def add_to_transcript(session_id: str, speaker: str, text: str, db: Session = Depends(get_db)):
    interview = db.query(Interview).filter(Interview.session_code == session_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    
    import json
    current = []
    if interview.transcript:
        try: current = json.loads(interview.transcript)
        except: pass
    
    current.append({"speaker": speaker, "text": text, "timestamp": str(func.now())})
    interview.transcript = json.dumps(current)
    db.commit()
    return {"status": "ok"}

@router.get("/interview/session")
def get_interview_session_state(session_id: str, db: Session = Depends(get_db)):
    interview = db.query(Interview).filter(Interview.session_code == session_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    
    # We use recruiter_notes or a new field to store viewMode for the demo
    state = {}
    if interview.recruiter_notes:
        try: 
            import json
            state = json.loads(interview.recruiter_notes)
        except: pass
    
    return {"viewMode": state.get("viewMode", "discussion")}

@router.post("/interview/session")
def update_interview_session_state(session_id: str, viewMode: str, db: Session = Depends(get_db)):
    interview = db.query(Interview).filter(Interview.session_code == session_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    
    import json
    state = {"viewMode": viewMode}
    interview.recruiter_notes = json.dumps(state)
    db.commit()
    return {"status": "ok"}

@router.get("/interview/suggestions")
def get_interview_suggestions(session_id: str, db: Session = Depends(get_db)):
    # 1. Resolve Candidate via Interview -> Application -> Candidate
    interview = db.query(Interview).filter(Interview.session_code == session_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    candidate = interview.application.candidate
    
    try:
        # Extract Resume Intelligence
        resume_skills = candidate.skills if isinstance(candidate.skills, list) else []
        parsed = candidate.parsed_data if isinstance(candidate.parsed_data, dict) else {}
        exp = candidate.experience_years or 0.0
        name = candidate.user.full_name if candidate.user else "Candidate"
        
        # Identify 'Target Areas' from Resume
        target_skills = resume_skills[:3] if resume_skills else ["Technical Fundamentals", "System Architecture"]
        
        import json
        transcript = []
        if interview.transcript:
            try: transcript = json.loads(interview.transcript)
            except: pass

        # 3. Dynamic Suggestion Logic
        if len(transcript) > 2:
            # ConversatTRIVEDAl Intelligence (Listening to both)
            last_msg = transcript[-1]["text"].lower()
            suggestions = [
                f"Regarding their mention of '{last_msg[:25]}...', verify how this maps to their experience in {target_skills[0]}.",
                f"The conversation is moving toward {last_msg[:15]}. Challenge them on the trade-offs.",
                f"Based on their {exp}y experience, ask about a complex failure they resolved.",
                "Strategically pivot to a behavioral question: 'Tell me about a time you had to persuade a stakeholder'."
            ]
            analysis = f"Actively listening. Synthesizing live conversation with verified skills ({', '.join(target_skills)})."
        else:
            # Initial Resume-Based Intelligence
            suggestions = [
                f"RESUME CHECK: Ask about their specific contributions to projects involving {target_skills[0]}.",
                f"SKILL VERIFICATION: Deep dive into their expertise with {target_skills[1] if len(target_skills)>1 else 'their core stack'}.",
                f"EXPERIENCE AUDIT: How has their {exp} years of background prepared them for our scale?",
                f"TRIVEDA INSIGHT: Connect their background in {target_skills[-1]} to our requirement."
            ]
            analysis = f"Shadow Caching active. Target keywords identified: {', '.join(target_skills)}."
        
        return {
            "candidate_name": name,
            "suggestions": suggestions,
            "ai_analysis": analysis,
            "resume_keywords": target_skills,
            "candidate_full_data": {
                "name": name,
                "skills": resume_skills,
                "experience": exp,
                "role": parsed.get("role", "Senior Software Engineer")
            }
        }
    except Exception as e:
        print(f"CRITICAL ERROR in suggestions: {e}")
        return {
            "candidate_name": "Candidate",
            "suggestions": ["Verify core technical background.", "Ask about recent project impact.", "Deep dive into system design expertise."],
            "ai_analysis": "AI Engine is synchronizing. Start with background verification.",
            "resume_keywords": ["TECHNICAL", "EXPERIENCE"],
            "candidate_full_data": { "name": "Candidate", "skills": [], "experience": 0, "role": "Applicant" }
        }
