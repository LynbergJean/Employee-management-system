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
def test_get_all_employees_returns_200_with_empty_list(auth_client):
    response = auth_client.get("/employees")
    assert response.status_code == 200
    assert response.json() == []


# 2 - Happy Path
def test_get_all_employees_returns_one_after_post(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.get("/employees")
    assert len(response.json()) == 1


# 3 - Happy Path
def test_get_all_employees_returns_correct_fields_on_each_item(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.get("/employees")
    employee = response.json()[0]
    assert "employeeID" in employee
    assert "name" in employee
    assert "email" in employee
    assert "department" in employee
    assert "role" in employee
    assert "status" in employee
    assert "createdAt" in employee


# 4 - Critical
def test_get_all_employees_returns_multiple_after_multiple_posts(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.post("/employees", json=VALID_EMPLOYEE_2)
    response = admin_client.get("/employees")
    assert len(response.json()) == 2


# 5 - Critical
def test_get_all_employees_does_not_return_deleted_employee(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.delete(f"/employees/{VALID_EMPLOYEE['employeeID']}")
    response = admin_client.get("/employees")
    ids = [e["employeeID"] for e in response.json()]
    assert VALID_EMPLOYEE["employeeID"] not in ids


# 6 - Critical
def test_get_all_employees_reflects_updated_fields_after_put(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    admin_client.put(f"/employees/{VALID_EMPLOYEE['employeeID']}", json={"role": "Senior Engineer"})
    response = admin_client.get("/employees")
    employee = next(e for e in response.json() if e["employeeID"] == VALID_EMPLOYEE["employeeID"])
    assert employee["role"] == "Senior Engineer"


# 7 - Negative
def test_get_all_employees_returns_list_not_dict(auth_client):
    response = auth_client.get("/employees")
    assert isinstance(response.json(), list)


# 8 - Negative
def test_get_all_employees_does_not_expose_mongo_underscore_id(admin_client):
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    response = admin_client.get("/employees")
    employee = response.json()[0]
    assert "_id" not in employee


# 9 - Edge Case
def test_get_all_employees_with_100_records_returns_all(admin_client):
    for i in range(100):
        admin_client.post("/employees", json={**VALID_EMPLOYEE, "employeeID": f"EMP{i:010d}", "email": f"emp{i}@company.com"})
    response = admin_client.get("/employees")
    assert len(response.json()) == 100


# 10 - Edge Case
def test_get_all_employees_returns_200_not_404_when_empty(auth_client):
    response = auth_client.get("/employees")
    assert response.status_code == 200
    assert response.json() == []
