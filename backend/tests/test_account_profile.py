from types import SimpleNamespace

from fastapi.testclient import TestClient

import server


def test_user_payload_does_not_use_email_prefix_as_customer_name():
    assert server._user_payload({"email": "not-a-name@example.com"})["name"] == ""


def test_signup_stores_phone_and_address_in_auth_metadata(monkeypatch):
    captured = {}
    user_metadata = {
        "name": "New Name",
        "phone": "514-555-1234",
        "address": "123 Main Street",
    }

    def fake_sb_auth(path, payload, token=None, method="POST"):
        captured.update(path=path, payload=payload)
        return {
            "session": {"access_token": "access-token", "refresh_token": "refresh-token", "expires_in": 3600},
            "user": {"email": payload["email"], "user_metadata": user_metadata},
        }, None

    monkeypatch.setattr(server, "sb_auth", fake_sb_auth)
    response = TestClient(server.app).post(
        "/api/auth/signup",
        json={
            "name": "New Name",
            "email": "customer@example.com",
            "password": "password123",
            "phone": "514-555-1234",
            "address": "123 Main Street",
        },
    )

    assert response.status_code == 200
    assert captured["path"] == "signup"
    assert captured["payload"]["data"] == user_metadata
    assert response.json()["user"]["phone"] == "514-555-1234"
    assert response.json()["user"]["address"] == "123 Main Street"


def test_account_profile_update_preserves_existing_auth_metadata(monkeypatch):
    user = {
        "email": "customer@example.com",
        "user_metadata": {"name": "Old Name", "avatar_url": "https://example.com/avatar.png", "role": "customer"},
    }
    captured = {}

    monkeypatch.setattr(server, "current_user_session", lambda request, response: (user, "session-token"))

    def fake_sb_auth(path, payload, token, method):
        captured.update(path=path, payload=payload, token=token, method=method)
        return {"email": user["email"], "user_metadata": payload["data"]}, None

    monkeypatch.setattr(server, "sb_auth", fake_sb_auth)
    client = TestClient(server.app)

    response = client.patch(
        "/api/auth/profile",
        json={"name": "New Name", "phone": "514-555-1234", "address": "123 Main Street"},
    )

    assert response.status_code == 200
    assert captured["path"] == "user"
    assert captured["method"] == "PUT"
    assert captured["token"] == "session-token"
    assert captured["payload"]["data"]["role"] == "customer"
    assert response.json()["user"] == {
        "email": "customer@example.com",
        "name": "New Name",
        "picture": "https://example.com/avatar.png",
        "phone": "514-555-1234",
        "address": "123 Main Street",
    }


def test_account_profile_update_rejects_invalid_phone():
    response = TestClient(server.app).patch(
        "/api/auth/profile",
        json={"name": "New Name", "phone": "invalid", "address": ""},
    )

    assert response.status_code == 422


def test_account_profile_update_rejects_whitespace_only_name():
    response = TestClient(server.app).patch(
        "/api/auth/profile",
        json={"name": "  ", "phone": None, "address": None},
    )

    assert response.status_code == 422


def test_account_profile_update_rejects_non_string_name():
    response = TestClient(server.app).patch(
        "/api/auth/profile",
        json={"name": 123, "phone": None, "address": None},
    )

    assert response.status_code == 422


def test_account_delete_removes_the_verified_auth_user_and_session(monkeypatch):
    deleted_user_ids = []
    user = {"id": "127ef598-43a8-4bdb-80a3-4f4f09a2ad5c", "email": "customer@example.com"}
    admin = SimpleNamespace(delete_user=lambda user_id: deleted_user_ids.append(user_id))
    monkeypatch.setattr(server, "current_user_session", lambda request, response: (user, "session-token"))
    monkeypatch.setattr(server, "sb", SimpleNamespace(auth=SimpleNamespace(admin=admin)))

    response = TestClient(server.app).delete("/api/auth/account")

    assert response.status_code == 200
    assert response.json() == {"ok": True}
    assert deleted_user_ids == [user["id"]]
    assert "Max-Age=0" in response.headers["set-cookie"]


def test_cors_allows_account_mutation_preflights():
    client = TestClient(server.app)
    for path, method in (
        ("/api/auth/profile", "PATCH"),
        ("/api/auth/account", "DELETE"),
    ):
        response = client.options(
            path,
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": method,
                "Access-Control-Request-Headers": "content-type",
            },
        )

        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
        assert method in response.headers["access-control-allow-methods"]


def test_app_startup_does_not_touch_supabase(monkeypatch):
    database_calls = []

    def record_database_call(table):
        database_calls.append(table)
        raise AssertionError("App startup must not access Supabase.")

    monkeypatch.setattr(server, "sb", SimpleNamespace(table=record_database_call))
    with TestClient(server.app):
        pass

    assert database_calls == []


def test_real_payment_routes_are_not_exposed():
    client = TestClient(server.app)

    assert client.post("/api/payments/checkout").status_code == 404
    assert client.post("/api/stripe/webhook").status_code == 404
