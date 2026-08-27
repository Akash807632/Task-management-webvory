from datetime import date, timedelta

from tests.conftest import register
from tests.test_tasks import make_task


def test_dashboard_counts(client, auth_headers):
    me = client.get("/api/auth/me", headers=auth_headers).json()

    make_task(client, auth_headers, status="pending")
    make_task(client, auth_headers, status="in_progress", assigned_to=me["id"])
    make_task(client, auth_headers, status="completed")
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    make_task(client, auth_headers, status="pending", due_date=yesterday)

    resp = client.get("/api/dashboard", headers=auth_headers)
    body = resp.json()
    assert body["total"] == 4
    assert body["pending"] == 2
    assert body["in_progress"] == 1
    assert body["completed"] == 1
    assert body["overdue"] == 1
    assert body["my_tasks"] == 1


def test_users_create_requires_admin(client, auth_headers):
    resp = client.post(
        "/api/users",
        json={"name": "New Person", "email": "new@example.com", "password": "password123"},
        headers=auth_headers,
    )
    assert resp.status_code == 403
