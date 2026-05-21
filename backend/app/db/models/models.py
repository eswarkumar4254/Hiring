from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, JSON, Float, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.db.base_class import Base

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    RECRUITER = "recruiter"
    CANDIDATE = "candidate"

class TenantType(str, enum.Enum):
    COMPANY = "company"
    EDUCATIONAL = "educational"

class ApplicationStatus(str, enum.Enum):
    APPLIED = "applied"
    SCREENING = "screening"
    SHORTLISTED = "shortlisted"
    INTERVIEW = "interview"
    OFFER = "offer"
    HIRED = "hired"
    REJECTED = "rejected"

class Tenant(Base):
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    domain = Column(String, unique=True, index=True)
    tenant_type = Column(SQLEnum(TenantType, values_callable=lambda x: [e.value for e in x]), default=TenantType.COMPANY)
    recruiter_limit = Column(Integer, default=10)
    candidate_limit = Column(Integer, default=100)
    branding_config = Column(JSON, default={}) # Logo, colors, etc.
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)

    users = relationship("User", back_populates="tenant")
    jobs = relationship("Job", back_populates="tenant")
    mcq_exams = relationship("MCQExam", back_populates="tenant")

class User(Base):
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    role = Column(SQLEnum(UserRole, values_callable=lambda x: [e.value for e in x]), default=UserRole.CANDIDATE)
    tenant_id = Column(Integer, ForeignKey("tenant.id"))
    parent_id = Column(Integer, index=True) # ID of user who created this account
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    must_reset_password = Column(Boolean, default=False)
    credits = Column(Float, default=100.0) # Default free credits
    active_features = Column(JSON, default=[]) # List of enabled feature IDs
    profile_pic_url = Column(String, nullable=True)
    biometric_status = Column(String, default="pending") # pending, verified, flagged
    security_flags = Column(JSON, default=[]) # Log of malpractice or security weaknesses detected
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    tenant = relationship("Tenant", back_populates="users")
    candidate_profile = relationship("Candidate", back_populates="user", uselist=False)

class Job(Base):
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    requirements = Column(Text)
    location = Column(String)
    salary_range = Column(String)
    base_salary = Column(Float, default=100000) # Added for Offer Strategist
    job_type = Column(String) # Full-time, Part-time, etc.
    status = Column(String, default="open") # open, closed, draft
    tenant_id = Column(Integer, ForeignKey("tenant.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    tenant = relationship("Tenant", back_populates="jobs")
    applications = relationship("Application", back_populates="job")

class Candidate(Base):
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"))
    resume_url = Column(String)
    parsed_data = Column(JSON) # JSONB in Postgres: skills, experience, education
    skills = Column(JSON) # List of skills for quick search
    experience_years = Column(Float)
    embedding = Column(JSON) # Store vector embeddings (would use pgvector in real prod)
    last_updated = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="candidate_profile")
    applications = relationship("Application", back_populates="candidate")
    lsrw_attempts = relationship("LSRWTestAttempt", back_populates="candidate")
    lsrw_achievements = relationship("LSRWAchievement", back_populates="candidate")
    mcq_enrollments = relationship("MCQExamEnrollment", back_populates="candidate")
    mcq_sessions = relationship("MCQExamSession", back_populates="candidate")

class Application(Base):
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("job.id"))
    candidate_id = Column(Integer, ForeignKey("candidate.id"))
    status = Column(SQLEnum(ApplicationStatus, values_callable=lambda x: [e.value for e in x]), default=ApplicationStatus.APPLIED)
    match_score = Column(Float)
    ai_analysis = Column(JSON) # Explanations, skill gaps
    retention_prediction = Column(JSON) # Added for Retention Predictor
    hiring_outcome_feedback = Column(Text) # Added for Learning Loop
    workflow_state = Column(JSON) # Current step in custom workflow
    applied_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    job = relationship("Job", back_populates="applications")
    candidate = relationship("Candidate", back_populates="applications")
    interviews = relationship("Interview", back_populates="application")

class Interview(Base):
    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("application.id"))
    scheduled_at = Column(DateTime(timezone=True))
    duration_minutes = Column(Integer)
    meeting_link = Column(String)
    session_code = Column(String, unique=True, index=True) # Unique code to join
    transcript = Column(Text)
    ai_summary = Column(Text)
    recruiter_notes = Column(Text)
    status = Column(String, default="scheduled") # scheduled, completed, cancelled

    application = relationship("Application", back_populates="interviews")

class AuditLog(Base):
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"))
    action = Column(String)
    resource_type = Column(String)
    resource_id = Column(Integer)
    details = Column(JSON)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

class Feature(Base):
    id = Column(String, primary_key=True) # e.g. "ai-interview", "resume-parsing"
    name = Column(String)
    description = Column(Text)
    credit_cost_per_use = Column(Float, default=0.0)
    monthly_subscription_credits = Column(Float, default=50.0)
    category = Column(String) # B2B, B2C

class CreditTransaction(Base):
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"))
    amount = Column(Float) # Positive for buy, negative for spend
    transaction_type = Column(String) # "purchase", "usage", "refund"
    description = Column(String)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

class LSRWTestAttempt(Base):
    __tablename__ = "lsrw_test_attempt"
    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidate.id"))
    exam_attempt_id = Column(String, unique=True, index=True)
    overall_score = Column(Float)
    section_scores = Column(JSON) # {listening: 80, speaking: 70, ...}
    test_date = Column(DateTime(timezone=True), server_default=func.now())
    is_completed = Column(Boolean, default=False)
    feedback = Column(JSON) # insights and AI comments
    
    candidate = relationship("Candidate", back_populates="lsrw_attempts")
    questions = relationship("LSRWQuestion", back_populates="attempt")
    responses = relationship("LSRWUserResponse", back_populates="attempt")

class LSRWQuestion(Base):
    __tablename__ = "lsrw_question"
    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("lsrw_test_attempt.id"))
    section_id = Column(String) # listening, speaking, reading, writing
    question_content = Column(JSON) # Stores text, options, or audio prompt
    correct_answer = Column(Text)
    
    attempt = relationship("LSRWTestAttempt", back_populates="questions")

class LSRWUserResponse(Base):
    __tablename__ = "lsrw_user_response"
    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("lsrw_test_attempt.id"))
    question_id = Column(Integer, ForeignKey("lsrw_question.id"), nullable=True)
    section_id = Column(String, nullable=True) # listening, speaking, reading, writing
    question_index = Column(Integer, nullable=True)
    student_answer = Column(Text)
    score = Column(Float)
    ai_analysis = Column(JSON)
    
    attempt = relationship("LSRWTestAttempt", back_populates="responses")

class LSRWAchievement(Base):
    __tablename__ = "lsrw_achievement"
    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidate.id"))
    badge_name = Column(String)
    badge_type = Column(String)
    earned_at = Column(DateTime(timezone=True), server_default=func.now())
    
    candidate = relationship("Candidate", back_populates="lsrw_achievements")

class MCQQuestion(Base):
    __tablename__ = "mcq_questions"
    id = Column(Integer, primary_key=True, index=True)
    prompt = Column(Text, nullable=False)
    option_a = Column(Text, nullable=False)
    option_b = Column(Text, nullable=False)
    option_c = Column(Text, nullable=False)
    option_d = Column(Text, nullable=False)
    correct_option = Column(String(1), nullable=False)
    topic = Column(String(120), default="general")
    sub_topic = Column(String(120), default="general")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    exam_links = relationship("MCQExamQuestion", back_populates="question")

class MCQExam(Base):
    __tablename__ = "mcq_exams"
    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenant.id"))
    code = Column(String(64), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    otp_hash = Column(String(255), nullable=False)
    otp_plain = Column(String(20), default="")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    tenant = relationship("Tenant", back_populates="mcq_exams")
    question_links = relationship("MCQExamQuestion", back_populates="exam")
    enrollments = relationship("MCQExamEnrollment", back_populates="exam")
    sessions = relationship("MCQExamSession", back_populates="exam")

class MCQExamQuestion(Base):
    __tablename__ = "mcq_exam_questions"
    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("mcq_exams.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("mcq_questions.id"), nullable=False)

    exam = relationship("MCQExam", back_populates="question_links")
    question = relationship("MCQQuestion", back_populates="exam_links")

class MCQExamEnrollment(Base):
    __tablename__ = "mcq_exam_enrollments"
    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("mcq_exams.id"), nullable=False)
    candidate_id = Column(Integer, ForeignKey("candidate.id"), nullable=True)
    student_email = Column(String(255), default="")

    exam = relationship("MCQExam", back_populates="enrollments")
    candidate = relationship("Candidate", back_populates="mcq_enrollments")

class MCQExamSession(Base):
    __tablename__ = "mcq_exam_sessions"
    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidate.id"), nullable=False)
    exam_id = Column(Integer, ForeignKey("mcq_exams.id"), nullable=False)
    status = Column(String(30), default="active")
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)

    candidate = relationship("Candidate", back_populates="mcq_sessions")
    exam = relationship("MCQExam", back_populates="sessions")
    answers = relationship("MCQExamAnswer", back_populates="session")

class MCQExamAnswer(Base):
    __tablename__ = "mcq_exam_answers"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("mcq_exam_sessions.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("mcq_questions.id"), nullable=False)
    selected_option = Column(String(1), nullable=False)
    is_correct = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("MCQExamSession", back_populates="answers")
