"""Every workspace is private: its people and records are invisible to all others."""
import asyncio

from app.db.mongo_db import LEGACY_WORKSPACE_ID, apply_indexes, migrate_to_workspaces

EMPLOYEE = {
    "employeeID": "EMP0000000001",
    "name": "Jane Doe",
    "email": "jane@company.com",
    "department": "Engineering",
    "role": "Engineer",
    "status": "Active",
}
OWNER_B = {"name": "Bea Owner", "email": "bea@test.com", "password": "beapass123"}


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def second_owner(client) -> str:
    client.post("/auth/register", json=OWNER_B)
    return client.post("/auth/login", json={"email": OWNER_B["email"], "password": OWNER_B["password"]}).json()["access_token"]


def test_another_workspace_cannot_see_or_change_my_employees(client, auth_admin_token):
    assert client.post("/employees", json=EMPLOYEE, headers=bearer(auth_admin_token)).status_code == 201
    other = second_owner(client)
    url = f"/employees/{EMPLOYEE['employeeID']}"

    assert client.get("/employees", headers=bearer(other)).json() == []
    assert client.get(url, headers=bearer(other)).status_code == 404
    assert client.put(url, json={"role": "Hacked"}, headers=bearer(other)).status_code == 404
    assert client.delete(url, headers=bearer(other)).status_code == 404
    # Still there, unchanged, for its owner.
    assert client.get(url, headers=bearer(auth_admin_token)).json()["role"] == "Engineer"


def test_two_workspaces_can_use_the_same_employee_id(client, auth_admin_token, test_db):
    asyncio.run(apply_indexes(test_db))
    other = second_owner(client)
    assert client.post("/employees", json=EMPLOYEE, headers=bearer(auth_admin_token)).status_code == 201
    assert client.post("/employees", json={**EMPLOYEE, "name": "Other Jane"}, headers=bearer(other)).status_code == 201
    assert client.get(f"/employees/{EMPLOYEE['employeeID']}", headers=bearer(other)).json()["name"] == "Other Jane"


def test_duplicate_id_in_the_same_workspace_is_still_409(client, auth_admin_token):
    client.post("/employees", json=EMPLOYEE, headers=bearer(auth_admin_token))
    assert client.post("/employees", json=EMPLOYEE, headers=bearer(auth_admin_token)).status_code == 409


def test_workspace_id_is_not_in_employee_responses(client, auth_admin_token):
    body = client.post("/employees", json=EMPLOYEE, headers=bearer(auth_admin_token)).json()
    assert "workspace_id" not in body


def test_employee_body_cannot_pick_a_workspace(client, auth_admin_token, test_db):
    client.post("/employees", json={**EMPLOYEE, "workspace_id": "someone-else"}, headers=bearer(auth_admin_token))
    stored = asyncio.run(test_db.employees.find_one({"employeeID": EMPLOYEE["employeeID"]}))
    assert stored["workspace_id"] != "someone-else"


# Moving data from before workspaces

def test_migration_puts_old_records_in_one_shared_workspace(test_db):
    asyncio.run(test_db.users.insert_many([
        {"name": "Old Admin", "email": "oa@test.com", "hashed_password": "x", "role": "admin", "activity_logs": []},
        {"name": "Old User", "email": "ou@test.com", "hashed_password": "x", "role": "user", "activity_logs": []},
    ]))
    asyncio.run(test_db.employees.insert_one({**EMPLOYEE, "createdAt": "2026-01-01"}))

    asyncio.run(migrate_to_workspaces(test_db))

    admin = asyncio.run(test_db.users.find_one({"email": "oa@test.com"}))
    user = asyncio.run(test_db.users.find_one({"email": "ou@test.com"}))
    employee = asyncio.run(test_db.employees.find_one({"employeeID": EMPLOYEE["employeeID"]}))
    assert admin["workspace_id"] == user["workspace_id"] == employee["workspace_id"] == LEGACY_WORKSPACE_ID
    assert "users:manage" in admin["permissions"]
    assert user["permissions"] == ["employees:read"]
    assert asyncio.run(test_db.workspaces.find_one({"workspace_id": LEGACY_WORKSPACE_ID}))["name"] == "Shared workspace"


def test_migration_leaves_current_records_alone(client, auth_admin_token, test_db):
    before = asyncio.run(test_db.users.find_one({"email": "admin@test.com"}))
    asyncio.run(migrate_to_workspaces(test_db))
    after = asyncio.run(test_db.users.find_one({"email": "admin@test.com"}))
    assert after["workspace_id"] == before["workspace_id"]
    assert after["permissions"] == before["permissions"]
    assert asyncio.run(test_db.workspaces.find_one({"workspace_id": LEGACY_WORKSPACE_ID})) is None


def test_apply_indexes_drops_the_old_global_employee_id_index(test_db):
    asyncio.run(test_db.employees.create_index("employeeID", unique=True))
    asyncio.run(apply_indexes(test_db))
    names = asyncio.run(test_db.employees.index_information())
    assert "employeeID_1" not in names
