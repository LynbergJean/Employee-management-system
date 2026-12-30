"""Admins create logins in their workspace and turn each permission on or off."""
import asyncio

import pytest

from tests.conftest import ADMIN_USER, REGULAR_USER

NEW_PERSON = {"name": "Sam Lee", "email": "sam@test.com", "password": "sampass123"}


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def login(client, person) -> str:
    response = client.post("/auth/login", json={"email": person["email"], "password": person["password"]})
    assert response.status_code == 200
    return response.json()["access_token"]


# Signing up

def test_signup_gets_every_permission_and_owns_a_new_workspace(client):
    response = client.post("/auth/register", json={**ADMIN_USER, "workspace_name": "Acme"})
    assert response.status_code == 201
    body = response.json()
    assert body["is_owner"] is True
    assert set(body["permissions"]) == {"employees:read", "employees:create", "employees:update", "employees:delete", "users:manage"}
    assert body["workspace"]["name"] == "Acme"


def test_signup_without_a_workspace_name_uses_the_persons_name(client):
    body = client.post("/auth/register", json=ADMIN_USER).json()
    assert body["workspace"]["name"] == "Admin User's workspace"


def test_me_shows_permissions_and_workspace(client, auth_admin_token):
    body = client.get("/auth/me", headers=bearer(auth_admin_token)).json()
    assert "users:manage" in body["permissions"]
    assert body["is_owner"] is True
    assert body["workspace"]["id"]
    assert "hashed_password" not in body


# Creating logins

def test_admin_creates_a_login_that_can_sign_in(client, auth_admin_token):
    response = client.post("/users", json={**NEW_PERSON, "permissions": ["employees:read", "employees:create"]}, headers=bearer(auth_admin_token))
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == NEW_PERSON["email"]
    assert body["permissions"] == ["employees:read", "employees:create"]
    assert body["is_owner"] is False
    assert "password" not in body and "hashed_password" not in body

    me = client.get("/auth/me", headers=bearer(login(client, NEW_PERSON))).json()
    assert me["permissions"] == ["employees:read", "employees:create"]


def test_new_login_lands_in_the_admins_workspace(client, auth_admin_token, test_db):
    client.post("/users", json=NEW_PERSON, headers=bearer(auth_admin_token))
    admin = asyncio.run(test_db.users.find_one({"email": ADMIN_USER["email"]}))
    person = asyncio.run(test_db.users.find_one({"email": NEW_PERSON["email"]}))
    assert person["workspace_id"] == admin["workspace_id"]


def test_new_login_defaults_to_read_only(client, auth_admin_token):
    body = client.post("/users", json=NEW_PERSON, headers=bearer(auth_admin_token)).json()
    assert body["permissions"] == ["employees:read"]


def test_new_login_password_is_hashed(client, auth_admin_token, test_db):
    client.post("/users", json=NEW_PERSON, headers=bearer(auth_admin_token))
    stored = asyncio.run(test_db.users.find_one({"email": NEW_PERSON["email"]}))
    assert stored["hashed_password"] != NEW_PERSON["password"]
    assert stored["hashed_password"].startswith("$2")


def test_duplicate_permissions_are_stored_once(client, auth_admin_token):
    body = client.post("/users", json={**NEW_PERSON, "permissions": ["employees:read", "employees:read"]}, headers=bearer(auth_admin_token)).json()
    assert body["permissions"] == ["employees:read"]


def test_creating_a_login_with_a_taken_email_returns_409(client, auth_admin_token):
    response = client.post("/users", json={**NEW_PERSON, "email": ADMIN_USER["email"]}, headers=bearer(auth_admin_token))
    assert response.status_code == 409


@pytest.mark.parametrize(
    "change",
    [{"permissions": ["employees:everything"]}, {"password": "123"}, {"email": "not-an-email"}, {"name": "S"}],
    ids=["unknown-permission", "short-password", "bad-email", "short-name"],
)
def test_invalid_new_login_returns_422(client, auth_admin_token, change):
    response = client.post("/users", json={**NEW_PERSON, **change}, headers=bearer(auth_admin_token))
    assert response.status_code == 422


def test_creating_a_login_is_logged_for_both_people(client, auth_admin_token):
    client.post("/users", json=NEW_PERSON, headers=bearer(auth_admin_token))
    admin_log = client.get("/auth/me", headers=bearer(auth_admin_token)).json()["activity_logs"]
    assert any(e["action"] == "user_created" and NEW_PERSON["email"] in e["detail"] for e in admin_log)
    person_log = client.get("/auth/me", headers=bearer(login(client, NEW_PERSON))).json()["activity_logs"]
    assert any(e["action"] == "account_created" for e in person_log)


# Who may manage logins

def test_member_without_users_manage_cannot_touch_logins(client, auth_user_token):
    assert client.get("/users", headers=bearer(auth_user_token)).status_code == 403
    assert client.post("/users", json=NEW_PERSON, headers=bearer(auth_user_token)).status_code == 403
    assert client.put(f"/users/{ADMIN_USER['email']}/permissions", json={"permissions": []}, headers=bearer(auth_user_token)).status_code == 403
    assert client.delete(f"/users/{ADMIN_USER['email']}", headers=bearer(auth_user_token)).status_code == 403


def test_user_endpoints_need_a_token(client):
    assert client.get("/users").status_code == 401
    assert client.post("/users", json=NEW_PERSON).status_code == 401


def test_cannot_grant_a_permission_you_do_not_have(client, auth_admin_token):
    manager = {**NEW_PERSON, "permissions": ["employees:read", "users:manage"]}
    client.post("/users", json=manager, headers=bearer(auth_admin_token))
    token = login(client, NEW_PERSON)

    other = {"name": "Kim Park", "email": "kim@test.com", "password": "kimpass123"}
    response = client.post("/users", json={**other, "permissions": ["employees:delete"]}, headers=bearer(token))
    assert response.status_code == 403
    response = client.post("/users", json={**other, "permissions": ["employees:read"]}, headers=bearer(token))
    assert response.status_code == 201


# Listing

def test_list_shows_only_my_workspace(client, auth_user_token, auth_admin_token):
    client.post("/auth/register", json={"name": "Other Owner", "email": "other@test.com", "password": "otherpass1"})
    emails = [u["email"] for u in client.get("/users", headers=bearer(auth_admin_token)).json()]
    assert emails == [ADMIN_USER["email"], REGULAR_USER["email"]]


# Changing permissions

def test_admin_grants_and_removes_permissions(client, auth_user_token, auth_admin_token):
    url = f"/users/{REGULAR_USER['email']}/permissions"
    response = client.put(url, json={"permissions": ["employees:read", "employees:delete"]}, headers=bearer(auth_admin_token))
    assert response.status_code == 200
    assert response.json()["permissions"] == ["employees:read", "employees:delete"]

    response = client.put(url, json={"permissions": []}, headers=bearer(auth_admin_token))
    assert response.json()["permissions"] == []
    # Takes effect on the member's existing token.
    assert client.get("/employees", headers=bearer(auth_user_token)).status_code == 403


def test_cannot_change_your_own_permissions(client, auth_admin_token):
    response = client.put(f"/users/{ADMIN_USER['email']}/permissions", json={"permissions": []}, headers=bearer(auth_admin_token))
    assert response.status_code == 403


def test_cannot_change_the_owner(client, auth_admin_token):
    client.post("/users", json={**NEW_PERSON, "permissions": ["employees:read", "users:manage"]}, headers=bearer(auth_admin_token))
    token = login(client, NEW_PERSON)
    response = client.put(f"/users/{ADMIN_USER['email']}/permissions", json={"permissions": ["employees:read"]}, headers=bearer(token))
    assert response.status_code == 403
    assert client.delete(f"/users/{ADMIN_USER['email']}", headers=bearer(token)).status_code == 403


def test_cannot_remove_a_permission_you_do_not_have(client, auth_admin_token):
    client.post("/users", json={**NEW_PERSON, "permissions": ["employees:read", "users:manage"]}, headers=bearer(auth_admin_token))
    full = {"name": "Kim Park", "email": "kim@test.com", "password": "kimpass123"}
    client.post("/users", json={**full, "permissions": ["employees:read", "employees:delete"]}, headers=bearer(auth_admin_token))
    token = login(client, NEW_PERSON)
    response = client.put(f"/users/{full['email']}/permissions", json={"permissions": ["employees:read"]}, headers=bearer(token))
    assert response.status_code == 403


def test_someone_in_another_workspace_looks_like_nobody(client, auth_admin_token):
    client.post("/auth/register", json={"name": "Other Owner", "email": "other@test.com", "password": "otherpass1"})
    response = client.put("/users/other@test.com/permissions", json={"permissions": []}, headers=bearer(auth_admin_token))
    assert response.status_code == 404
    assert client.delete("/users/other@test.com", headers=bearer(auth_admin_token)).status_code == 404


def test_unknown_user_returns_404(client, auth_admin_token):
    response = client.put("/users/ghost@test.com/permissions", json={"permissions": []}, headers=bearer(auth_admin_token))
    assert response.status_code == 404


# Removing logins

def test_admin_removes_a_login_and_its_token_stops_working(client, auth_user_token, auth_admin_token):
    response = client.delete(f"/users/{REGULAR_USER['email']}", headers=bearer(auth_admin_token))
    assert response.status_code == 204
    assert client.get("/auth/me", headers=bearer(auth_user_token)).status_code == 401
    emails = [u["email"] for u in client.get("/users", headers=bearer(auth_admin_token)).json()]
    assert REGULAR_USER["email"] not in emails


def test_cannot_remove_yourself(client, auth_admin_token):
    assert client.delete(f"/users/{ADMIN_USER['email']}", headers=bearer(auth_admin_token)).status_code == 403
