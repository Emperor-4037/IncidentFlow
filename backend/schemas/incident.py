from datetime import datetime
from typing import Optional
import uuid

from pydantic import BaseModel

from models.incident import IncidentSeverity, IncidentStatus
from schemas.user import UserBrief


class IncidentBase(BaseModel):
    title: str
    description: Optional[str] = None
    severity: IncidentSeverity = IncidentSeverity.MEDIUM


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[IncidentSeverity] = None
    status: Optional[IncidentStatus] = None
    assignee_id: Optional[uuid.UUID] = None


class CommentResponse(BaseModel):
    id: uuid.UUID
    content: str
    created_at: datetime
    author: Optional[UserBrief] = None

    model_config = {"from_attributes": True}


class AuditLogResponse(BaseModel):
    id: uuid.UUID
    action: str
    details: Optional[dict] = None
    created_at: datetime
    actor: Optional[UserBrief] = None

    model_config = {"from_attributes": True}


class IncidentResponse(IncidentBase):
    id: uuid.UUID
    status: IncidentStatus
    reporter: Optional[UserBrief] = None
    assignee: Optional[UserBrief] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class IncidentDetailResponse(IncidentResponse):
    comments: list[CommentResponse] = []
    audit_logs: list[AuditLogResponse] = []


class IncidentListResponse(BaseModel):
    items: list[IncidentResponse]
    total: int
    skip: int
    limit: int


class CommentCreate(BaseModel):
    content: str
