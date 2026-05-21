from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.db.models.models import UserRole, ApplicationStatus, TenantType

# Tenant Schemas
class TenantBase(BaseModel):
    name: str
    domain: str
    tenant_type: TenantType = TenantType.COMPANY
    recruiter_limit: int = 10
    candidate_limit: int = 100

class TenantCreate(TenantBase):
    pass

class TenantOut(TenantBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

class TenantProvisionRequest(BaseModel):
    tenant_in: TenantCreate
    admin_email: EmailStr
    admin_password: str
    admin_full_name: str

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: UserRole = UserRole.CANDIDATE
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    password: Optional[str] = None
    tenant_id: Optional[int] = None
    parent_id: Optional[int] = None

class UserUpdate(UserBase):
    password: Optional[str] = None

class UserOut(UserBase):
    id: int
    tenant_id: Optional[int] = None
    parent_id: Optional[int] = None
    must_reset_password: bool
    profile_pic_url: Optional[str] = None
    biometric_status: Optional[str] = None
    security_flags: Optional[List[Dict[str, Any]]] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    user: Optional[Dict[str, Any]] = None

class TokenData(BaseModel):
    email: Optional[str] = None

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

# Job Schemas
class JobBase(BaseModel):
    title: str
    description: str
    requirements: str
    location: Optional[str] = None
    salary_range: Optional[str] = None
    job_type: Optional[str] = None

class JobCreate(JobBase):
    tenant_id: int

class JobOut(JobBase):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# Candidate Schemas
class CandidateBase(BaseModel):
    resume_url: Optional[str] = None

class CandidateOut(CandidateBase):
    id: int
    user: UserOut
    parsed_data: Optional[Dict[str, Any]] = None
    skills: Optional[List[str]] = None
    experience_years: Optional[float] = None

    class Config:
        from_attributes = True

# Application Schemas
class ApplicationBase(BaseModel):
    job_id: int
    candidate_id: int

class ApplicationOut(ApplicationBase):
    id: int
    status: ApplicationStatus
    match_score: Optional[float] = None
    ai_analysis: Optional[Dict[str, Any]] = None
    applied_at: datetime

    class Config:
        from_attributes = True

# AI Schemas
class ResumeParseRequest(BaseModel):
    resume_text: str

class ResumeParseResponse(BaseModel):
    skills: List[str]
    experience: List[Dict[str, Any]]
    education: List[Dict[str, Any]]
    summary: str

# LSRW Schemas
class LSRWResponseCreate(BaseModel):
    attempt_id: int
    section_id: str
    question_index: int
    student_answer: str
    score: float
    ai_analysis: Optional[Dict[str, Any]] = None

class LSRWTestAttemptCreate(BaseModel):
    exam_attempt_id: str
    test_date: Optional[datetime] = None

class LSRWTestAttemptOut(BaseModel):
    id: int
    exam_attempt_id: str
    overall_score: Optional[float] = None
    section_scores: Optional[Dict[str, Any]] = None
    test_date: Optional[datetime] = None
    is_completed: bool
    feedback: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class LSRWAchievementOut(BaseModel):
    id: int
    badge_name: str
    badge_type: str
    earned_at: datetime

    class Config:
        from_attributes = True

class GenerateQuestionsRequest(BaseModel):
    title: str
    skills: List[str]
    experience: float

# MCQ / QGS Schemas
class MCQQuestionIn(BaseModel):
    prompt: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str = Field(pattern="^[ABCDabcd]$")
    topic: str = "general"
    sub_topic: str = "general"

class MCQBulkUploadIn(BaseModel):
    questions: List[MCQQuestionIn]

class MCQExamCreateIn(BaseModel):
    code: str
    title: str
    question_ids: List[int]
    student_emails: List[str] = Field(default_factory=list)

class MCQAutoGenerateIn(BaseModel):
    topic: str
    difficulty: str = "medium"
    question_count: int = Field(ge=1, le=50)
    image_question_count: int = Field(default=0, ge=0, le=20)
    diagram_question_count: int = Field(default=0, ge=0, le=20)
    admin_request: Optional[str] = None
    code: Optional[str] = None
    title: Optional[str] = None
    student_emails: List[str] = Field(default_factory=list)

class MCQExamOut(BaseModel):
    exam_code: str
    title: str
    verification_code: str
    is_active: bool
    is_public: bool
    question_count: int
    assigned_students: int
    created_at: Optional[datetime] = None

class MCQQuestionOut(BaseModel):
    id: int
    prompt: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    topic: str
    sub_topic: str
    correct_option: str

class MCQExamSessionOut(BaseModel):
    id: int
    exam_id: int
    status: str
    started_at: datetime
    ended_at: Optional[datetime] = None
    title: Optional[str] = None
    exam_code: Optional[str] = None

class MCQAnswerIn(BaseModel):
    question_id: int
    selected_option: str

class MCQSessionSubmitIn(BaseModel):
    answers: List[MCQAnswerIn]
