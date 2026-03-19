import uuid
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.deps import get_current_user, require_admin_or_responder
from crud import incident as incident_crud
from crud import comment as comment_crud
from models.user import User
from models.incident import IncidentSeverity, IncidentStatus
from schemas.incident import (
    CommentCreate,
    CommentResponse,
    IncidentCreate,
    IncidentDetailResponse,
    IncidentListResponse,
    IncidentResponse,
    IncidentUpdate,
)
from services.notifications import notify_incident_update

router = APIRouter(prefix="/incidents", tags=["Incidents"])


@router.get("", response_model=IncidentListResponse)
async def list_incidents(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    status: Optional[IncidentStatus] = None,
    severity: Optional[IncidentSeverity] = None,
    assignee_id: Optional[uuid.UUID] = None,
    search: Optional[str] = Query(None, min_length=1),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items, total = await incident_crud.get_incidents(
        db,
        skip=skip,
        limit=limit,
        status=status,
        severity=severity,
        assignee_id=assignee_id,
        search=search,
    )
    return IncidentListResponse(items=items, total=total, skip=skip, limit=limit)


@router.post("", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED)
async def create_incident(
    incident_in: IncidentCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    incident = await incident_crud.create_incident(db, incident_in, reporter_id=current_user.id)
    background_tasks.add_task(
        notify_incident_update,
        incident_id=str(incident.id),
        action="created",
        actor_name=current_user.full_name,
        title=incident.title,
        severity=incident.severity,
    )
    return incident


@router.get("/{incident_id}", response_model=IncidentDetailResponse)
async def get_incident(
    incident_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    incident = await incident_crud.get_incident(db, incident_id)
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    return incident


@router.patch("/{incident_id}", response_model=IncidentDetailResponse)
async def update_incident(
    incident_id: uuid.UUID,
    update_data: IncidentUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_or_responder),
):
    incident = await incident_crud.get_incident(db, incident_id)
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")

    updated = await incident_crud.update_incident(db, incident, update_data, actor_id=current_user.id)

    changed_fields = update_data.model_dump(exclude_unset=True)
    if changed_fields:
        background_tasks.add_task(
            notify_incident_update,
            incident_id=str(incident_id),
            action="updated",
            actor_name=current_user.full_name,
            title=updated.title,
            severity=updated.severity,
            changes=changed_fields,
        )
    return updated


@router.post("/{incident_id}/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
async def add_comment(
    incident_id: uuid.UUID,
    comment_in: CommentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    incident = await incident_crud.get_incident(db, incident_id)
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    comment = await comment_crud.create_comment(
        db, incident_id=incident_id, user_id=current_user.id, content=comment_in.content
    )
    return comment
