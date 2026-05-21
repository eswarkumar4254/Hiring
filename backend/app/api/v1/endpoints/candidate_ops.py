from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Any
from app.db.session import get_db
from app.db.models.models import Candidate, User
from app.services.ai.retention_predictor import retention_predictor
from app.services.ai.copilot import ai_copilot

from app.db.models.models import Candidate, User, Interview

from app.db.models.models import Candidate, User, Interview, Application

router = APIRouter()

@router.get("/invitations")
def get_invitations(email: str, db: Session = Depends(get_db)):
    # 1. Find user by email (normalize and strip)
    user = db.query(User).filter(User.email == email.strip().lower()).first()
    if not user or not user.candidate_profile:
        return []
    
    # 2. Find all interviews for this candidate's application
    candidate_id = user.candidate_profile.id
    interviews = db.query(Interview).join(Application).filter(Application.candidate_id == candidate_id, Interview.status == "scheduled").all()
    
    results = []
    for intv in interviews:
        results.append({
            "id": intv.id,
            "session_code": intv.session_code,
            "job_title": intv.application.job.title if intv.application.job else "General Interview",
            "scheduled_at": intv.scheduled_at,
            "recruiter_name": "Senior Recruiter" 
        })
    return results

@router.post("/verify-session")
def verify_session(session_code: str, db: Session = Depends(get_db)):
    interview = db.query(Interview).filter(Interview.session_code == session_code).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Invalid session code. Please check your notification.")
    
    if interview.status == "completed":
        raise HTTPException(status_code=400, detail="This interview session has already ended.")
    
    return {
        "status": "authorized",
        "interview_id": interview.id,
        "candidate_id": interview.application.candidate_id,
        "job_title": interview.application.job.title if interview.application.job else "General Interview"
    }

@router.get("/roadmap/{user_id}")
async def get_candidate_roadmap(user_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.user_id == user_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")
        
    skills = candidate.skills if isinstance(candidate.skills, list) else []
    experience = candidate.experience_years or 0.0
    
    target_role = "Senior Engineer"
    latest_app = db.query(Application).filter(Application.candidate_id == candidate.id).order_by(Application.applied_at.desc()).first()
    if latest_app and latest_app.job:
        target_role = latest_app.job.title
        
    roadmap = await ai_copilot.generate_growth_roadmap(skills, experience, target_role)
    return roadmap

@router.post("/intelligence")
def update_candidate_intelligence(data: dict, db: Session = Depends(get_db)):
    user_id = data.get("user_id")
    candidate = db.query(Candidate).filter(Candidate.user_id == user_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Update candidate with AI scores
    candidate.match_score = data.get("score")
    # candidate.ai_analysis = data # store more details
    db.commit()
    return {"status": "success", "score": candidate.match_score}

@router.post("/sync-resume-mock")
def sync_resume_mock(data: dict, db: Session = Depends(get_db)):
    email = data.get("email")
    skills = data.get("skills", [])
    experience = data.get("experience", 0.0)
    
    user = db.query(User).filter(User.email == email.lower()).first()
    if not user or not user.candidate_profile:
        raise HTTPException(status_code=404, detail="Candidate profile not found")
    
    candidate = user.candidate_profile
    candidate.skills = skills
    candidate.experience_years = experience
    candidate.parsed_data = { "skills": skills, "experience": experience, "mock_status": "verified" }
    
    db.commit()
    return {"status": "success", "synced_skills": skills, "synced_exp": experience}

@router.get("/retention-prediction/{candidate_id}")
def get_retention_prediction(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    candidate_data = {
        "experience": candidate.parsed_data.get("experience", []) if isinstance(candidate.parsed_data, dict) else [],
        "skills": candidate.skills if isinstance(candidate.skills, list) else []
    }
    
    latest_app = db.query(Application).filter(Application.candidate_id == candidate_id).order_by(Application.applied_at.desc()).first()
    job_data = {}
    if latest_app and latest_app.job:
        job_data = {
            "title": latest_app.job.title,
            "description": latest_app.job.description
        }
        
    prediction = retention_predictor.predict_retention(candidate_data, job_data)
    
    risk_level = "low"
    score = int(prediction["retention_probability"].replace('%', ''))
    if score < 70:
        risk_level = "high"
    elif score < 85:
        risk_level = "medium"
        
    return {
        "retention_score": score,
        "risk_level": risk_level,
        "factors": prediction["risk_factors"] or ["Stable professional trajectory"]
    }
