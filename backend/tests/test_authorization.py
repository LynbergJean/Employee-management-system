"""Who may do what: the role checks on the employee endpoints.

Members can read, only admins can write, and the role that counts is the one
stored in the database, not the one written into the token at sign-in.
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


# Members can read but not write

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


# The stored role is what counts

def test_demoted_admin_loses_write_access_with_the_same_token(client, auth_admin_token, test_db):
    # The token was issued while the account was an admin and still says so.
    assert client.post("/employees", json=VALID_EMPLOYEE, headers=bearer(auth_admin_token)).status_code == 201

    asyncio.run(test_db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"role": "user"}}))

    response = client.delete(EMPLOYEE_URL, headers=bearer(auth_admin_token))
    assert response.status_code == 403


def test_token_for_a_deleted_account_is_rejected(client, auth_user_token, test_db):
    asyncio.run(test_db.users.delete_many({}))
    assert client.get("/employees", headers=bearer(auth_user_token)).status_code == 401


def test_public_signup_cannot_choose_the_admin_role(client, test_db):
    user = {"name": "Eve", "email": "eve@example.com", "password": "password123", "role": "admin"}
    response = client.post("/auth/register", json=user)
    assert response.status_code == 201
    assert response.json()["role"] == "user"
    stored = asyncio.run(test_db.users.find_one({"email": user["email"]}))
    assert stored["role"] == "user"
