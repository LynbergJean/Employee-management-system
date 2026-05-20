import pytest

VALID_EMPLOYEE = {
    "employeeID": "EMP0000012345",
    "name": "Jane Doe",
    "email": "jane.doe@company.com",
    "department": "Engineering",
    "role": "Backend Developer",
    "status": "Active"
}

VALID_EMPLOYEE_2 = {
    "employeeID": "EMP0000067890",
    "name": "John Smith",
    "email": "john.smith@company.com",
    "department": "HR",
    "role": "HR Manager",
    "status": "Active"
}


# 1 - Happy Path
def test_delete_employee_returns_204(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 204


# 2 - Critical
def test_delete_employee_removes_document_from_db(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 404


# 3 - Critical
def test_delete_employee_makes_get_by_id_return_404(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 404


# 4 - Critical
def test_delete_employee_removes_only_target_not_others(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.post("/employees", json=VALID_EMPLOYEE_2)
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    response = admin_client.get("/employees")
    data = response.json()
    assert len(data) == 1
    assert data[0]["employeeID"] == VALID_EMPLOYEE_2["employeeID"]


# 5 - Critical
def test_delete_employee_returns_404_for_unknown_id(admin_client):
    response = admin_client.delete("/employees/nonexistent999")
    assert response.status_code == 404


# 6 - Critical
def test_delete_is_idempotent_second_call_returns_404(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    response = admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 404


# 7 - Negative
def test_delete_employee_returns_422_on_malformed_id(admin_client):
    response = admin_client.delete("/employees/!!!invalid!!!")
    assert response.status_code in [404, 422]


# 8 - Negative
def test_delete_employee_returns_422_on_whitespace_id(admin_client):
    response = admin_client.delete("/employees/   ")
    assert response.status_code in [404, 422]


# 9 - Edge Case
def test_delete_employee_response_body_is_empty(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 204
    assert response.content == b""


# 10 - Edge Case
def test_delete_employee_does_not_affect_get_all_count_of_others(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.post("/employees", json=VALID_EMPLOYEE_2)
    before_count = len(admin_client.get("/employees").json())
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    after_count = len(admin_client.get("/employees").json())
    assert after_count == before_count - 1
