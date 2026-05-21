"""
core/deps.py — FastAPI dependency functions (get_current_admin, get_current_student)
"""
from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.orm import Session

from core.security import decode_token
from db.database import get_db
from db.models import Admin, Student

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/admin/login")


def _get_token_payload(token: str = Depends(oauth2_scheme)) -> dict:
    try:
        return decode_token(token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_current_admin(
    payload: dict = Depends(_get_token_payload),
    db: Session = Depends(get_db),
) -> Admin:
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    admin = db.query(Admin).filter(Admin.email == payload.get("sub")).first()
    if not admin or not admin.is_active:
        raise HTTPException(status_code=401, detail="Admin account not found")
    return admin


def get_current_student(
    payload: dict = Depends(_get_token_payload),
    db: Session = Depends(get_db),
) -> Student:
    if payload.get("role") != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    student = db.query(Student).filter(Student.email == payload.get("sub")).first()
    if not student or not student.is_active:
        raise HTTPException(status_code=401, detail="Student account not found")
    return student
