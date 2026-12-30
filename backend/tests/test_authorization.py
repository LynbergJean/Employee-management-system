"""Who may do what: the permission checks on the employee endpoints.

A read-only member can read but not write, each write needs its own permission,
and the permissions that count are the ones stored in the database right now.
"""
import asyncio

import pytest

ADMIN_EMAIL = "admin@test.com"  # the account conftest's auth_admin_token signs in as
VALID_EMPLOYEE = {
    "employeeID": "EMP0000012345",
    "name": "Jane Doe",
    "email": "jane.doe@company.com",
    "department": "Engineering",
    "role": "Backend Developer",
    "status": "Active",
}
EMPLOYEE_URL = f"/employees/{VALID_EMPLOYEE['employeeID']}"


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def existing_employee(client, auth_admin_token):
    response = client.post("/employees", json=VALID_EMPLOYEE, headers=bearer(auth_admin_token))
    assert response.status_code == 201
    return response.json()


# A read-only member can read but not write

def test_member_cannot_create_employee(client, auth_user_token, test_db):
    response = client.post("/employees", json=VALID_EMPLOYEE, headers=bearer(auth_user_token))
    assert response.status_code == 403
    assert response.json()["detail"] == "Insufficient permissions"
    stored = asyncio.run(test_db.employees.find_one({"employeeID": VALID_EMPLOYEE["employeeID"]}))
    assert stored is None


def test_member_cannot_update_employee(client, existing_employee, auth_user_token, auth_admin_token):
    response = client.put(EMPLOYEE_URL, json={"role": "Hacked"}, headers=bearer(auth_user_token))
    assert response.status_code == 403
    after = client.get(EMPLOYEE_URL, headers=bearer(auth_admin_token)).json()
    assert after["role"] == VALID_EMPLOYEE["role"]


def test_member_cannot_delete_employee(client, existing_employee, auth_user_token, auth_admin_token):
    response = client.delete(EMPLOYEE_URL, headers=bearer(auth_user_token))
    assert response.status_code == 403
    assert client.get(EMPLOYEE_URL, headers=bearer(auth_admin_token)).status_code == 200


def test_member_can_read_employees(client, existing_employee, auth_user_token):
    assert client.get("/employees", headers=bearer(auth_user_token)).status_code == 200
    assert client.get(EMPLOYEE_URL, headers=bearer(auth_user_token)).status_code == 200


# No token, or a bad one, gets 401 everywhere

@pytest.mark.parametrize(
    "method, url, body",
    [
        ("get", "/employees", None),
        ("get", EMPLOYEE_URL, None),
        ("post", "/employees", VALID_EMPLOYEE),
        ("put", EMPLOYEE_URL, {"role": "Engineer"}),
        ("delete", EMPLOYEE_URL, None),
        ("get", "/auth/me", None),
    ],
)
@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer not-a-jwt"}], ids=["no-token", "garbage-token"])
def test_requests_without_a_valid_token_get_401(client, method, url, body, headers):
    kwargs = {"headers": headers}
    if body is not None:
        kwargs["json"] = body
    response = getattr(client, method)(url, **kwargs)
    assert response.status_code == 401


# The stored permissions are what count

def test_removing_a_permission_applies_to_the_same_token(client, auth_admin_token, test_db):
    assert client.post("/employees", json=VALID_EMPLOYEE, headers=bearer(auth_admin_token)).status_code == 201

    asyncio.run(test_db.users.update_one({"email": ADMIN_EMAIL}, {"$pull": {"permissions": "employees:delete"}}))

    response = client.delete(EMPLOYEE_URL, headers=bearer(auth_admin_token))
    assert response.status_code == 403
    assert client.get(EMPLOYEE_URL, headers=bearer(auth_admin_token)).status_code == 200


def test_token_for_a_deleted_account_is_rejected(client, auth_user_token, test_db):
    asyncio.run(test_db.users.delete_many({}))
    assert client.get("/employees", headers=bearer(auth_user_token)).status_code == 401


def test_token_carries_no_permissions(client, auth_admin_token):
    from jose import jwt
    claims = jwt.get_unverified_claims(auth_admin_token)
    assert set(claims) == {"sub", "exp", "iat"}


# Each permission unlocks exactly one action

@pytest.mark.parametrize(
    "permission, method, url, body, ok",
    [
        ("employees:read", "get", "/employees", None, 200),
        ("employees:create", "post", "/employees", {**VALID_EMPLOYEE, "employeeID": "EMP0000099999"}, 201),
        ("employees:update", "put", EMPLOYEE_URL, {"role": "Lead"}, 200),
        ("employees:delete", "delete", EMPLOYEE_URL, None, 204),
    ],
)
def test_each_permission_allows_only_its_own_action(client, existing_employee, auth_admin_token, test_db, permission, method, url, body, ok):
    person = {"name": "Pat Only", "email": "pat@test.com", "password": "patpass123"}
    created = client.post("/users", json={**person, "permissions": [permission]}, headers=bearer(auth_admin_token))
    assert created.status_code == 201
    token = client.post("/auth/login", json={"email": person["email"], "password": person["password"]}).json()["access_token"]

    kwargs = {"headers": bearer(token)}
    if body is not None:
        kwargs["json"] = body
    assert getattr(client, method)(url, **kwargs).status_code == ok

    # Every other write is still refused.
    others = {
        "employees:create": ("post", "/employees", {**VALID_EMPLOYEE, "employeeID": "EMP0000088888"}),
        "employees:update": ("put", EMPLOYEE_URL, {"role": "Nope"}),
        "employees:delete": ("delete", EMPLOYEE_URL, None),
    }
    for other, (m, u, b) in others.items():
        if other == permission:
            continue
        kw = {"headers": bearer(token)}
        if b is not None:
            kw["json"] = b
        assert getattr(client, m)(u, **kw).status_code in (403, 404), other


def test_without_read_permission_you_cannot_list_employees(client, existing_employee, auth_admin_token):
    person = {"name": "No Read", "email": "noread@test.com", "password": "noread123"}
    client.post("/users", json={**person, "permissions": []}, headers=bearer(auth_admin_token))
    token = client.post("/auth/login", json={"email": person["email"], "password": person["password"]}).json()["access_token"]
    assert client.get("/employees", headers=bearer(token)).status_code == 403
    assert client.get(EMPLOYEE_URL, headers=bearer(token)).status_code == 403
    # They can still see their own account.
    assert client.get("/auth/me", headers=bearer(token)).status_code == 200


def test_public_signup_cannot_join_someone_elses_workspace(client, existing_employee, auth_admin_token, test_db):
    admin = asyncio.run(test_db.users.find_one({"email": ADMIN_EMAIL}))
    user = {
        "name": "Eve", "email": "eve@example.com", "password": "password123",
        "workspace_id": admin["workspace_id"], "is_owner": False, "permissions": [],
    }
    response = client.post("/auth/register", json=user)
    assert response.status_code == 201
    stored = asyncio.run(test_db.users.find_one({"email": user["email"]}))
    assert stored["workspace_id"] != admin["workspace_id"]
    assert stored["is_owner"] is True

    token = client.post("/auth/login", json={"email": user["email"], "password": user["password"]}).json()["access_token"]
    assert client.get("/employees", headers=bearer(token)).json() == []
