import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health(client: AsyncClient):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient):
    # Register
    payload = {
        "email": "testuser@example.com",
        "full_name": "Test User",
        "password": "TestPass123!",
        "role": "viewer",
    }
    resp = await client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["email"] == "testuser@example.com"

    # Login
    resp = await client.post(
        "/api/v1/auth/login",
        data={"username": "testuser@example.com", "password": "TestPass123!"},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    assert token


@pytest.mark.asyncio
async def test_register_duplicate_email(client: AsyncClient):
    payload = {
        "email": "dup@example.com",
        "full_name": "Dup User",
        "password": "Pass1234!",
        "role": "viewer",
    }
    await client.post("/api/v1/auth/register", json=payload)
    resp = await client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    payload = {"email": "wrong@example.com", "full_name": "Wrong", "password": "Pass1!", "role": "viewer"}
    await client.post("/api/v1/auth/register", json=payload)
    resp = await client.post(
        "/api/v1/auth/login", data={"username": "wrong@example.com", "password": "badpass"}
    )
    assert resp.status_code == 401


async def _get_token(client: AsyncClient, email: str, password: str = "Pass1234!") -> str:
    await client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Helper User", "password": password, "role": "responder"},
    )
    resp = await client.post(
        "/api/v1/auth/login", data={"username": email, "password": password}
    )
    return resp.json()["access_token"]


@pytest.mark.asyncio
async def test_get_me(client: AsyncClient):
    token = await _get_token(client, "me@example.com")
    resp = await client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "me@example.com"


@pytest.mark.asyncio
async def test_create_incident(client: AsyncClient):
    token = await _get_token(client, "creator@example.com")
    resp = await client.post(
        "/api/v1/incidents",
        json={"title": "DB outage", "description": "The main DB is down", "severity": "critical"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["title"] == "DB outage"
    assert data["status"] == "open"
    assert data["severity"] == "critical"


@pytest.mark.asyncio
async def test_list_incidents(client: AsyncClient):
    token = await _get_token(client, "lister@example.com")
    await client.post(
        "/api/v1/incidents",
        json={"title": "Service Down", "severity": "high"},
        headers={"Authorization": f"Bearer {token}"},
    )
    resp = await client.get(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 1
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_update_incident_status(client: AsyncClient):
    token = await _get_token(client, "updater@example.com")
    create_resp = await client.post(
        "/api/v1/incidents",
        json={"title": "Network flap", "severity": "medium"},
        headers={"Authorization": f"Bearer {token}"},
    )
    incident_id = create_resp.json()["id"]

    patch_resp = await client.patch(
        f"/api/v1/incidents/{incident_id}",
        json={"status": "investigating"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "investigating"


@pytest.mark.asyncio
async def test_add_comment(client: AsyncClient):
    token = await _get_token(client, "commenter@example.com")
    create_resp = await client.post(
        "/api/v1/incidents",
        json={"title": "API errors", "severity": "high"},
        headers={"Authorization": f"Bearer {token}"},
    )
    incident_id = create_resp.json()["id"]

    comment_resp = await client.post(
        f"/api/v1/incidents/{incident_id}/comments",
        json={"content": "Investigating the root cause now."},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert comment_resp.status_code == 201
    assert comment_resp.json()["content"] == "Investigating the root cause now."


@pytest.mark.asyncio
async def test_unauthenticated_access(client: AsyncClient):
    resp = await client.get("/api/v1/incidents")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_dashboard_stats(client: AsyncClient):
    token = await _get_token(client, "dash@example.com")
    resp = await client.get(
        "/api/v1/dashboard/stats",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "total" in data
    assert "by_status" in data
