from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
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
    joined_date = Column(Date, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True, server_default="1")
    deactivated_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

    # Relationship to 7-day workout plans
    workout_plans = relationship(
        "WorkoutPlan",
        back_populates="member",
        cascade="all, delete-orphan",
        order_by="WorkoutPlan.id",
    )
    # Membership history protected by ON DELETE RESTRICT (no delete cascade)
    memberships = relationship(
        "Membership",
        back_populates="member",
        order_by="Membership.id.desc()",
        passive_deletes=True,
    )

    __table_args__ = (Index("ix_members_is_active", "is_active"),)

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


class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False)
    name = Column(String(50), nullable=False)
    duration_months = Column(Integer, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True, server_default="1")

    __table_args__ = (
        CheckConstraint("duration_months IN (1, 3, 6, 12)", name="ck_membership_plans_duration"),
    )

    def __repr__(self):
        return f"<MembershipPlan {self.code} ({self.duration_months}m)>"


class Membership(Base):
    __tablename__ = "memberships"

    id = Column(Integer, primary_key=True, index=True)
    member_id = Column(Integer, ForeignKey("members.id", ondelete="RESTRICT"), nullable=False)
    plan_id = Column(Integer, ForeignKey("membership_plans.id", ondelete="RESTRICT"), nullable=False)
    start_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)
    is_current = Column(Boolean, nullable=False, default=True, server_default="1")
    renewed_from_id = Column(Integer, ForeignKey("memberships.id", ondelete="SET NULL"), nullable=True)
    created_by_admin_id = Column(Integer, ForeignKey("admins.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))

    member = relationship("Member", back_populates="memberships")
    plan = relationship("MembershipPlan")
    renewed_from = relationship("Membership", remote_side=[id])
    created_by_admin = relationship("Admin")

    __table_args__ = (
        CheckConstraint("expiry_date >= start_date", name="ck_memberships_dates"),
        CheckConstraint("is_current IN (0, 1)", name="ck_memberships_is_current"),
        Index(
            "uq_memberships_one_current_per_member",
            "member_id",
            unique=True,
            sqlite_where=text("is_current = 1"),
        ),
        Index("ix_memberships_member_current", "member_id", "is_current"),
        Index("ix_memberships_expiry_date", "expiry_date"),
        Index("ix_memberships_plan_id", "plan_id"),
    )

    def __repr__(self):
        return f"<Membership member={self.member_id} {self.start_date}..{self.expiry_date} current={self.is_current}>"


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
