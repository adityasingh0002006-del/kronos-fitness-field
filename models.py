from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from database import Base

class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)  # Phone number
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    trainer_name = Column(String(100), default="Floor Trainer")
    has_diet_plan = Column(Boolean, default=False)
    diet_details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship to 7-day workout plans
    workout_plans = relationship("WorkoutPlan", back_populates="member", cascade="all, delete-orphan", order_by="WorkoutPlan.id")

    def __repr__(self):
        return f"<Member {self.username} - {self.full_name}>"


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id = Column(Integer, primary_key=True, index=True)
    member_id = Column(Integer, ForeignKey("members.id", ondelete="CASCADE"), nullable=False)
    day_of_week = Column(String(20), nullable=False)  # Monday, Tuesday, etc.
    muscle_group = Column(String(100), default="REST & RECOVERY")
    exercise_list = Column(Text, default="Rest Day - Mobility, hydration, active recovery.")

    member = relationship("Member", back_populates="workout_plans")

    def __repr__(self):
        return f"<WorkoutPlan {self.day_of_week}: {self.muscle_group}>"


class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True, server_default="1")

    def __repr__(self):
        return f"<Admin {self.username}>"


class AdminSession(Base):
    __tablename__ = "admin_sessions"

    token_hash = Column(String(64), primary_key=True)
    admin_id = Column(Integer, ForeignKey("admins.id", ondelete="CASCADE"), nullable=False)
    csrf_token = Column(String(64), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False)
    last_activity_at = Column(DateTime(timezone=True), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)

    admin = relationship("Admin")
    __table_args__ = (
        Index("admin_sessions_admin_id_idx", "admin_id"),
        Index("admin_sessions_expires_at_idx", "expires_at"),
    )


class AdminLoginAttempt(Base):
    __tablename__ = "admin_login_attempts"

    attempt_key = Column(String(64), primary_key=True)
    failed_attempts = Column(Integer, nullable=False, default=0)
    window_started_at = Column(DateTime(timezone=True), nullable=False)
    blocked_until = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False)
