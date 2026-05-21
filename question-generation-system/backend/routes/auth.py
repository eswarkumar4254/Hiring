"""
routes/auth.py — Login routes for Admin and Student (standalone)
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.security import verify_password, create_access_token
from db.database import get_db
from db.models import Admin, Student

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    email: str


@router.post("/admin/login", response_model=TokenResponse)
def admin_login(payload: LoginRequest, db: Session = Depends(get_db)):
    admin = db.query(Admin).filter(Admin.email == payload.email.strip().lower()).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    token = create_access_token(subject=admin.email, role="admin")
    return TokenResponse(access_token=token, role="admin", email=admin.email)


@router.post("/student/login", response_model=TokenResponse)
def student_login(payload: LoginRequest, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.email == payload.email.strip().lower()).first()
    if not student or not verify_password(payload.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not student.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    token = create_access_token(subject=student.email, role="student")
    return TokenResponse(access_token=token, role="student", email=student.email)


class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str = ""


@router.post("/student/register", response_model=TokenResponse)
def student_register(payload: RegisterRequest, db: Session = Depends(get_db)):
    from core.security import hash_password
    email = payload.email.strip().lower()
    if db.query(Student).filter(Student.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    student = Student(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    token = create_access_token(subject=student.email, role="student")
    return TokenResponse(access_token=token, role="student", email=student.email)
