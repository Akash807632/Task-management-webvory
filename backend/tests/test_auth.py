from tests.conftest import register


def test_register_and_login(client):
    resp = register(client)
    assert resp.status_code == 201
    assert resp.json()["user"]["email"] == "test@example.com"

    resp = client.post("/api/auth/login", json={"email": "test@example.com", "password": "password123"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_duplicate_email(client):
    register(client)
    resp = register(client)
    assert resp.status_code == 400


def test_wrong_password(client):
    register(client)
    resp = client.post("/api/auth/login", json={"email": "test@example.com", "password": "wrong"})
    assert resp.status_code == 401


def test_me_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401


def test_me(client, auth_headers):
    resp = client.get("/api/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["name"] == "Test User"
