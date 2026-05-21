from __future__ import annotations
from datetime import datetime
from typing import Optional
from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey,
    Integer, String, Text, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


# ── Admin ─────────────────────────────────────────────────────────────────────
class Admin(Base):
    __tablename__ = "admins"

    id: Mapped[int]          = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str]       = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool]  = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())


# ── Student ───────────────────────────────────────────────────────────────────
class Student(Base):
    __tablename__ = "students"

    id: Mapped[int]           = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str]        = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str]    = mapped_column(String(255), default="")
    is_active: Mapped[bool]   = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())

    sessions: Mapped[list["ExamSession"]] = relationship("ExamSession", back_populates="student")
    enrollments: Mapped[list["ExamEnrollment"]] = relationship("ExamEnrollment", back_populates="student")


# ── Question ──────────────────────────────────────────────────────────────────
class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int]               = mapped_column(Integer, primary_key=True, index=True)
    prompt: Mapped[str]           = mapped_column(Text, nullable=False)
    option_a: Mapped[str]         = mapped_column(Text, nullable=False)
    option_b: Mapped[str]         = mapped_column(Text, nullable=False)
    option_c: Mapped[str]         = mapped_column(Text, nullable=False)
    option_d: Mapped[str]         = mapped_column(Text, nullable=False)
    correct_option: Mapped[str]   = mapped_column(String(1), nullable=False)
    topic: Mapped[str]            = mapped_column(String(120), default="general")
    sub_topic: Mapped[str]        = mapped_column(String(120), default="general")
    created_at: Mapped[datetime]  = mapped_column(DateTime, default=func.now())

    exam_links: Mapped[list["ExamQuestion"]] = relationship("ExamQuestion", back_populates="question")


# ── Exam ──────────────────────────────────────────────────────────────────────
class Exam(Base):
    __tablename__ = "exams"

    id: Mapped[int]            = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str]          = mapped_column(String(64), unique=True, index=True, nullable=False)
    title: Mapped[str]         = mapped_column(String(255), nullable=False)
    otp_hash: Mapped[str]      = mapped_column(String(255), nullable=False)
    otp_plain: Mapped[str]     = mapped_column(String(20), default="")
    is_active: Mapped[bool]    = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())

    question_links: Mapped[list["ExamQuestion"]]   = relationship("ExamQuestion", back_populates="exam")
    enrollments: Mapped[list["ExamEnrollment"]]    = relationship("ExamEnrollment", back_populates="exam")
    sessions: Mapped[list["ExamSession"]]          = relationship("ExamSession", back_populates="exam")


# ── ExamQuestion (pivot) ──────────────────────────────────────────────────────
class ExamQuestion(Base):
    __tablename__ = "exam_questions"

    id: Mapped[int]         = mapped_column(Integer, primary_key=True, index=True)
    exam_id: Mapped[int]    = mapped_column(Integer, ForeignKey("exams.id"), nullable=False)
    question_id: Mapped[int] = mapped_column(Integer, ForeignKey("questions.id"), nullable=False)

    exam: Mapped["Exam"]         = relationship("Exam", back_populates="question_links")
    question: Mapped["Question"] = relationship("Question", back_populates="exam_links")


# ── ExamEnrollment (pivot) ────────────────────────────────────────────────────
class ExamEnrollment(Base):
    __tablename__ = "exam_enrollments"

    id: Mapped[int]              = mapped_column(Integer, primary_key=True, index=True)
    exam_id: Mapped[int]         = mapped_column(Integer, ForeignKey("exams.id"), nullable=False)
    student_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("students.id"), nullable=True)
    student_email: Mapped[str]   = mapped_column(String(255), default="")

    exam: Mapped["Exam"]       = relationship("Exam", back_populates="enrollments")
    student: Mapped["Student"] = relationship("Student", back_populates="enrollments")


# ── ExamSession ───────────────────────────────────────────────────────────────
class ExamSession(Base):
    __tablename__ = "exam_sessions"

    id: Mapped[int]             = mapped_column(Integer, primary_key=True, index=True)
    student_id: Mapped[int]     = mapped_column(Integer, ForeignKey("students.id"), nullable=False)
    exam_id: Mapped[int]        = mapped_column(Integer, ForeignKey("exams.id"), nullable=False)
    status: Mapped[str]         = mapped_column(String(30), default="active")
    started_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    student: Mapped["Student"] = relationship("Student", back_populates="sessions")
    exam: Mapped["Exam"]       = relationship("Exam", back_populates="sessions")
    answers: Mapped[list["ExamAnswer"]] = relationship("ExamAnswer", back_populates="session")


# ── ExamAnswer ────────────────────────────────────────────────────────────────
class ExamAnswer(Base):
    __tablename__ = "exam_answers"

    id: Mapped[int]              = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int]      = mapped_column(Integer, ForeignKey("exam_sessions.id"), nullable=False)
    question_id: Mapped[int]     = mapped_column(Integer, ForeignKey("questions.id"), nullable=False)
    selected_option: Mapped[str] = mapped_column(String(1), nullable=False)
    is_correct: Mapped[bool]     = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=func.now())

    session: Mapped["ExamSession"] = relationship("ExamSession", back_populates="answers")
