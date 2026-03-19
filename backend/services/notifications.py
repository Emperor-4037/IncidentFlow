"""
Notification service - uses background tasks to emit events.
In production this would integrate with email/Slack/PagerDuty etc.
For now, events are logged to stdout and can be extended to any backend.
"""

import logging
from typing import Optional

logger = logging.getLogger("incidentflow.notifications")


async def notify_incident_update(
    incident_id: str,
    action: str,
    actor_name: str,
    title: str,
    severity: str,
    changes: Optional[dict] = None,
):
    """
    Async background notification dispatcher.
    Extend this to call email/Slack/webhook APIs as needed.
    """
    message = f"[NOTIFICATION] Incident '{title}' (ID: {incident_id}) was {action} by {actor_name}. Severity: {severity}."
    if changes:
        message += f" Changes: {changes}"
    logger.info(message)
    # TODO: Add real notification channels here:
    # - await send_slack_message(...)
    # - await send_email(...)
    # - await trigger_pagerduty(...)
