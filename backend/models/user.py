import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Enum, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from core.database import Base


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    RESPONDER = "responder"
    VIEWER = "viewer"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(UserRole), default=UserRole.VIEWER, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    reported_incidents = relationship(
        "Incident", back_populates="reporter", foreign_keys="Incident.reporter_id"
    )
    assigned_incidents = relationship(
        "Incident", back_populates="assignee", foreign_keys="Incident.assignee_id"
    )
    comments = relationship("Comment", back_populates="author")
    audit_logs = relationship("AuditLog", back_populates="actor")
