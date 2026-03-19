import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from models.incident import Incident, IncidentStatus, IncidentSeverity
from models.audit_log import AuditLog
from schemas.incident import IncidentCreate, IncidentUpdate
from models.comment import Comment

async def get_incident(db: AsyncSession, incident_id: uuid.UUID) -> Optional[Incident]:
    result = await db.execute(
        select(Incident)
        .options(
            selectinload(Incident.reporter),
            selectinload(Incident.assignee),
            selectinload(Incident.comments).selectinload(Comment.author),
            selectinload(Incident.audit_logs).selectinload(AuditLog.actor),
        )
        .where(Incident.id == incident_id)
    )
    return result.scalar_one_or_none()


async def get_incidents(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 50,
    status: Optional[IncidentStatus] = None,
    severity: Optional[IncidentSeverity] = None,
    assignee_id: Optional[uuid.UUID] = None,
    search: Optional[str] = None,
) -> tuple[list[Incident], int]:
    query = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.assignee),
    )

    if status:
        query = query.where(Incident.status == status)
    if severity:
        query = query.where(Incident.severity == severity)
    if assignee_id:
        query = query.where(Incident.assignee_id == assignee_id)
    if search:
        query = query.where(
            or_(
                Incident.title.ilike(f"%{search}%"),
                Incident.description.ilike(f"%{search}%"),
            )
        )

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    query = query.order_by(Incident.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return list(result.scalars().all()), total


async def create_incident(
    db: AsyncSession, incident_in: IncidentCreate, reporter_id: uuid.UUID
) -> Incident:
    db_incident = Incident(
        title=incident_in.title,
        description=incident_in.description,
        severity=incident_in.severity,
        reporter_id=reporter_id,
    )
    db.add(db_incident)
    await db.flush()

    # Create audit log entry
    log = AuditLog(
        incident_id=db_incident.id,
        actor_id=reporter_id,
        action="incident_created",
        details={"title": incident_in.title, "severity": incident_in.severity},
    )
    db.add(log)
    await db.commit()
    await db.refresh(db_incident)
    return db_incident


async def update_incident(
    db: AsyncSession,
    incident: Incident,
    update_data: IncidentUpdate,
    actor_id: uuid.UUID,
) -> Incident:
    old_status = incident.status
    old_severity = incident.severity
    update_dict = update_data.model_dump(exclude_unset=True)

    for field, value in update_dict.items():
        setattr(incident, field, value)

    # Set resolved_at when resolving
    if update_dict.get("status") in (IncidentStatus.RESOLVED, IncidentStatus.CLOSED):
        if not incident.resolved_at:
            incident.resolved_at = datetime.now(timezone.utc)

    changes = {}
    if "status" in update_dict and update_dict["status"] != old_status:
        changes["status"] = {"from": old_status, "to": update_dict["status"]}
    if "severity" in update_dict and update_dict["severity"] != old_severity:
        changes["severity"] = {"from": old_severity, "to": update_dict["severity"]}
    if "assignee_id" in update_dict:
        changes["assignee_id"] = update_dict["assignee_id"]

    if changes:
        log = AuditLog(
            incident_id=incident.id,
            actor_id=actor_id,
            action="incident_updated",
            details=changes,
        )
        db.add(log)

    await db.commit()
    await db.refresh(incident)
    return incident


async def get_dashboard_stats(db: AsyncSession) -> dict:
    result = await db.execute(
        select(Incident.status, func.count(Incident.id)).group_by(Incident.status)
    )
    status_counts = {row[0]: row[1] for row in result.all()}

    sev_result = await db.execute(
        select(Incident.severity, func.count(Incident.id)).group_by(Incident.severity)
    )
    sev_counts = {row[0]: row[1] for row in sev_result.all()}

    return {
        "by_status": status_counts,
        "by_severity": sev_counts,
        "total": sum(status_counts.values()),
        "open": status_counts.get(IncidentStatus.OPEN, 0),
        "investigating": status_counts.get(IncidentStatus.INVESTIGATING, 0),
        "resolved": status_counts.get(IncidentStatus.RESOLVED, 0),
        "closed": status_counts.get(IncidentStatus.CLOSED, 0),
    }
