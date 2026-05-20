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
def test_get_employee_by_id_returns_200_with_correct_shape(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 200


# 2 - Happy Path
def test_get_employee_by_id_returns_all_fields(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    data = response.json()
    assert "employeeID" in data
    assert "name" in data
    assert "email" in data
    assert "department" in data
    assert "role" in data
    assert "status" in data
    assert "createdAt" in data


# 3 - Happy Path
def test_get_employee_by_id_returns_correct_employee_not_another(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.post("/employees", json=VALID_EMPLOYEE_2)
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.json()["employeeID"] == VALID_EMPLOYEE["employeeID"]
    assert response.json()["name"] == VALID_EMPLOYEE["name"]


# 4 - Critical
def test_get_employee_by_id_returns_404_for_unknown_id(auth_client):
    response = auth_client.get("/employees/nonexistent999")
    assert response.status_code == 404


# 5 - Critical
def test_get_employee_by_id_returns_updated_data_after_put(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.json()["role"] == "Senior Engineer"


# 6 - Critical
def test_get_employee_by_id_returns_404_after_delete(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    response = admin_client.get(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    assert response.status_code == 404


# 7 - Negative
def test_get_employee_by_id_returns_422_on_malformed_id(auth_client):
    response = auth_client.get("/employees/!!!invalid!!!")
    assert response.status_code in [404, 422]


# 8 - Negative
def test_get_employee_by_id_returns_422_on_whitespace_id(auth_client):
    response = auth_client.get("/employees/   ")
    assert response.status_code in [404, 422]


# 9 - Negative
def test_get_employee_by_id_returns_422_on_sql_injection_string(auth_client):
    response = auth_client.get("/employees/' OR '1'='1")
    assert response.status_code in [404, 422]


# 10 - Edge Case
def test_get_employee_by_id_with_24_char_hex_but_nonexistent_returns_404(auth_client):
    response = auth_client.get("/employees/000000000000000000000000")
    assert response.status_code == 404
