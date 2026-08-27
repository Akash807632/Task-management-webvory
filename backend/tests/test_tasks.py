from tests.conftest import register


def make_task(client, headers, **overrides):
    data = {"title": "Write report", "description": "quarterly numbers", "priority": "high"}
    data.update(overrides)
    return client.post("/api/tasks", json=data, headers=headers)


def test_create_and_get(client, auth_headers):
    resp = make_task(client, auth_headers)
    assert resp.status_code == 201
    task_id = resp.json()["id"]

    resp = client.get(f"/api/tasks/{task_id}", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["title"] == "Write report"
    assert resp.json()["status"] == "pending"


def test_invalid_payload(client, auth_headers):
    resp = client.post("/api/tasks", json={"title": "", "status": "nope"}, headers=auth_headers)
    assert resp.status_code == 422


def test_update(client, auth_headers):
    task_id = make_task(client, auth_headers).json()["id"]
    resp = client.put(f"/api/tasks/{task_id}", json={"status": "completed", "priority": "low"}, headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "completed"


def test_status_patch(client, auth_headers):
    task_id = make_task(client, auth_headers).json()["id"]
    resp = client.patch(f"/api/tasks/{task_id}/status", json={"status": "blocked"}, headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "blocked"


def test_not_found(client, auth_headers):
    assert client.get("/api/tasks/9999", headers=auth_headers).status_code == 404


def test_filters_and_pagination(client, auth_headers):
    for i in range(5):
        make_task(client, auth_headers, title=f"Task {i}", priority="low")
    make_task(client, auth_headers, title="Shopify sync", priority="urgent")

    resp = client.get("/api/tasks?priority=urgent", headers=auth_headers)
    assert resp.json()["total"] == 1

    resp = client.get("/api/tasks?search=shopify", headers=auth_headers)
    assert resp.json()["total"] == 1
    assert resp.json()["items"][0]["title"] == "Shopify sync"

    resp = client.get("/api/tasks?page=2&limit=4", headers=auth_headers)
    body = resp.json()
    assert body["total"] == 6
    assert body["pages"] == 2
    assert len(body["items"]) == 2


def test_delete_needs_permission(client, auth_headers):
    task_id = make_task(client, auth_headers).json()["id"]

    other = register(client, name="Other", email="other@example.com")
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}

    # a member who didn't create the task can't delete it
    assert client.delete(f"/api/tasks/{task_id}", headers=other_headers).status_code == 403
    # the creator can
    assert client.delete(f"/api/tasks/{task_id}", headers=auth_headers).status_code == 204


def test_comments(client, auth_headers):
    task_id = make_task(client, auth_headers).json()["id"]
    resp = client.post(f"/api/tasks/{task_id}/comments", json={"comment": "on it"}, headers=auth_headers)
    assert resp.status_code == 201

    resp = client.get(f"/api/tasks/{task_id}/comments", headers=auth_headers)
    assert len(resp.json()) == 1


def test_activity_logged(client, auth_headers):
    task_id = make_task(client, auth_headers).json()["id"]
    client.patch(f"/api/tasks/{task_id}/status", json={"status": "in_progress"}, headers=auth_headers)

    resp = client.get(f"/api/tasks/{task_id}/activity", headers=auth_headers)
    actions = [a["action"] for a in resp.json()]
    assert "created" in actions
    assert "updated" in actions
