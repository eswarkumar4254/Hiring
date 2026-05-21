from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.db.session import get_db
from app.db.models.models import LSRWTestAttempt, LSRWUserResponse, LSRWQuestion, LSRWAchievement, User, Candidate
from app.schemas.schemas import LSRWTestAttemptOut, LSRWTestAttemptCreate, LSRWResponseCreate, LSRWAchievementOut
from app.api.v1.endpoints.auth import get_current_user

router = APIRouter()

@router.post("/start-test", response_model=LSRWTestAttemptOut)
def start_test(
    data: LSRWTestAttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    print(f"DEBUG: start_test called for user: {current_user.email}")
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    if not candidate:
        print(f"DEBUG: Candidate profile NOT FOUND for user_id: {current_user.id}")
        raise HTTPException(status_code=404, detail="Candidate profile not found")
    
    print(f"DEBUG: Found candidate: {candidate.id}")
    # Check if attempt already exists
    db_attempt = db.query(LSRWTestAttempt).filter(LSRWTestAttempt.exam_attempt_id == data.exam_attempt_id).first()
    if db_attempt:
        return db_attempt

    db_attempt = LSRWTestAttempt(
        candidate_id=candidate.id,
        exam_attempt_id=data.exam_attempt_id,
        test_date=data.test_date or None,
        is_completed=False
    )
    db.add(db_attempt)
    db.commit()
    db.refresh(db_attempt)
    return db_attempt

@router.post("/submit-response")
def submit_response(
    data: LSRWResponseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify attempt belongs to user
    attempt = db.query(LSRWTestAttempt).filter(LSRWTestAttempt.id == data.attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    if attempt.candidate_id != candidate.id:
        raise HTTPException(status_code=403, detail="Not authorized for this attempt")

    # Save response
    db_response = LSRWUserResponse(
        attempt_id=data.attempt_id,
        section_id=data.section_id,
        question_index=data.question_index,
        student_answer=data.student_answer,
        score=data.score,
        ai_analysis=data.ai_analysis
    )
    db.add(db_response)
    db.commit()
    return {"status": "success"}

@router.post("/complete-test/{attempt_id}", response_model=LSRWTestAttemptOut)
def complete_test(
    attempt_id: int,
    results: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    attempt = db.query(LSRWTestAttempt).filter(LSRWTestAttempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    attempt.overall_score = results.get("overallScore")
    attempt.section_scores = results.get("sectionScores")
    attempt.feedback = {
        "feedback": results.get("feedback"),
        "insights": results.get("insights")
    }
    attempt.is_completed = True
    
    db.commit()
    db.refresh(attempt)
    
    # Check for achievements
    candidate_id = attempt.candidate_id
    if attempt.overall_score >= 90:
        _add_achievement(db, candidate_id, "Elite Performer", "score")
    
    # Check if this is the first test
    total_tests = db.query(LSRWTestAttempt).filter(LSRWTestAttempt.candidate_id == candidate_id, LSRWTestAttempt.is_completed == True).count()
    if total_tests == 1:
        _add_achievement(db, candidate_id, "First Step Taken", "milestone")

    return attempt

def _add_achievement(db: Session, candidate_id: int, name: str, type: str):
    exists = db.query(LSRWAchievement).filter(
        LSRWAchievement.candidate_id == candidate_id,
        LSRWAchievement.badge_name == name
    ).first()
    if not exists:
        achievement = LSRWAchievement(
            candidate_id=candidate_id,
            badge_name=name,
            badge_type=type
        )
        db.add(achievement)
        db.commit()

@router.get("/history", response_model=List[LSRWTestAttemptOut])
def get_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    if not candidate:
        return []
    return db.query(LSRWTestAttempt).filter(LSRWTestAttempt.candidate_id == candidate.id).order_by(LSRWTestAttempt.test_date.desc()).all()

@router.get("/achievements", response_model=List[LSRWAchievementOut])
def get_achievements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.id).first()
    if not candidate:
        return []
    return db.query(LSRWAchievement).filter(LSRWAchievement.candidate_id == candidate.id).all()
