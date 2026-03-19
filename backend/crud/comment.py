import uuid
from sqlalchemy.ext.asyncio import AsyncSession

from models.comment import Comment
from models.audit_log import AuditLog
from sqlalchemy.orm import selectinload
from sqlalchemy import select


async def create_comment(
    db: AsyncSession,
    incident_id: uuid.UUID,
    user_id: uuid.UUID,
    content: str,
) -> Comment:
    # Also log the comment as an audit entry
    log = AuditLog(
        incident_id=incident_id,
        actor_id=user_id,
        action="comment_added",
        details={"preview": content[:100]},
    )
    db.add(log)

    comment = Comment(
        incident_id=incident_id,
        user_id=user_id,
        content=content,
    )
    db.add(comment)
    await db.commit()

    # Re-fetch with author loaded
    result = await db.execute(
        select(Comment)
        .options(selectinload(Comment.author))
        .where(Comment.id == comment.id)
    )
    return result.scalar_one()
