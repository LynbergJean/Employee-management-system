import pytest

VALID_EMPLOYEE = {
    "employeeID": "EMP0000012345",
    "name": "Jane Doe",
    "email": "jane.doe@company.com",
    "department": "Engineering",
    "role": "Backend Developer",
    "status": "Active"
}


# 1 - Happy Path
def test_put_employee_returns_200_with_updated_field(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    assert response.status_code == 200
    assert response.json()["role"] == "Senior Engineer"


# 2 - Happy Path
def test_put_employee_can_update_single_field(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"department": "Product"})
    assert response.json()["department"] == "Product"


# 3 - Happy Path
def test_put_employee_can_update_all_fields_at_once(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    updates = {
        "name": "Jane Smith",
        "email": "jane.smith@company.com",
        "department": "Product",
        "role": "Product Manager",
        "status": "Inactive"
    }
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json=updates)
    data = response.json()
    assert data["name"] == "Jane Smith"
    assert data["email"] == "jane.smith@company.com"
    assert data["department"] == "Product"
    assert data["role"] == "Product Manager"
    assert data["status"] == "Inactive"


# 4 - Critical
def test_put_employee_persists_changes_to_db(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.json()["role"] == "Senior Engineer"


# 5 - Critical
def test_put_employee_does_not_overwrite_unchanged_fields(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    data = response.json()
    assert data["name"] == VALID_EMPLOYEE["name"]
    assert data["email"] == VALID_EMPLOYEE["email"]
    assert data["department"] == VALID_EMPLOYEE["department"]


# 6 - Critical
def test_put_employee_returns_404_for_unknown_id(admin_client):
    response = admin_client.put("/employees/nonexistent999", json={"role": "Engineer"})
    assert response.status_code == 404


# 7 - Critical
def test_put_employee_updatedAt_is_set_automatically(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    assert response.json()["updatedAt"] is not None


# 8 - Negative
def test_put_employee_returns_422_on_empty_body(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={})
    assert response.status_code == 422


# 9 - Negative
def test_put_employee_returns_422_on_invalid_email(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"email": "not-an-email"})
    assert response.status_code == 422


# 10 - Negative
def test_put_employee_returns_422_on_name_too_short(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"name": "J"})
    assert response.status_code == 422


# 11 - Negative
def test_put_employee_returns_422_on_malformed_id(admin_client):
    response = admin_client.put("/employees/!!!invalid!!!", json={"role": "Engineer"})
    assert response.status_code in [404, 422]


# 12 - Negative
def test_put_employee_cannot_update_employeeID(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"employeeID": "hacked999", "role": "Engineer"})
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 200
    assert response.json()["employeeID"] == VALID_EMPLOYEE["employeeID"]


# 13 - Edge Case
def test_put_employee_with_same_value_returns_200_no_error(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": VALID_EMPLOYEE["role"]})
    assert response.status_code == 200


# 14 - Edge Case
def test_put_employee_with_extra_unknown_fields_ignored(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Engineer", "unknownField": "ignored"})
    assert response.status_code == 200
    assert "unknownField" not in response.json()


# 15 - Edge Case
def test_put_employee_sequential_updates_reflect_latest_state(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Staff Engineer"})
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.json()["role"] == "Staff Engineer"


# Characterization test: update response contains updatedAt
def test_update_employee_response_contains_updatedAt(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    data = response.json()
    assert "updatedAt" in data
    assert data["updatedAt"] is not None


# Characterization test: updatedAt changes on second update
def test_update_employee_updatedAt_changes_on_second_update(admin_client):
    import time
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response1 = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    first_updated = response1.json()["updatedAt"]
    time.sleep(0.01)  # small delay to ensure different timestamp
    response2 = admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Staff Engineer"})
    second_updated = response2.json()["updatedAt"]
    assert second_updated != first_updated
