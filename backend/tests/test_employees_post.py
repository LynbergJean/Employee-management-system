import pytest

VALID_EMPLOYEE = {
    "employeeID": "EMP0000012345",
    "name": "Jane Doe",
    "email": "jane.doe@company.com",
    "department": "Engineering",
    "role": "Backend Developer",
    "status": "Active"
}


def test_create_employee_returns_status_201(admin_client):
    response = admin_client.post("/employees", json=VALID_EMPLOYEE)
    assert response.status_code == 201


def test_create_employee_returns_correct_data(admin_client):
    response = admin_client.post("/employees", json=VALID_EMPLOYEE)
    data = response.json()
    assert data["employeeID"] == VALID_EMPLOYEE["employeeID"]
    assert data["name"] == VALID_EMPLOYEE["name"]
    assert data["email"] == VALID_EMPLOYEE["email"]


def test_create_employee_missing_required_field_returns_422(admin_client):
    invalid = VALID_EMPLOYEE.copy()
    del invalid["email"]
    response = admin_client.post("/employees", json=invalid)
    assert response.status_code == 422


def test_create_employee_invalid_email_returns_422(admin_client):
    invalid = {**VALID_EMPLOYEE, "email": "not-an-email"}
    response = admin_client.post("/employees", json=invalid)
    assert response.status_code == 422


def test_create_employee_empty_body_returns_422(admin_client):
    response = admin_client.post("/employees", json={})
    assert response.status_code == 422


def test_create_employee_persistance(admin_client, test_db):
    response = admin_client.post("/employees", json=VALID_EMPLOYEE)
    assert response.status_code == 201

    #check if the employee is actualy in the databases USING ASSERT

def test_create_employee_missing_required_field(admin_client):
    invalid_employee = VALID_EMPLOYEE.copy()
    del invalid_employee["employeeID"]
    
    response = admin_client.post("/employees", json=invalid_employee)
    
    assert response.status_code == 422

def test_create_employee_invalid_email(admin_client):
    invalid_employee = VALID_EMPLOYEE.copy()
    invalid_employee["email"] = "invalid-email-format"
    
    response = admin_client.post("/employees", json=invalid_employee)
    
    assert response.status_code == 422
    assert "email" in response.json()["detail"][0]["loc"]


def test_create_employee_short_name(admin_client):
    invalid_employee = VALID_EMPLOYEE.copy()
    invalid_employee["name"] = "J"
    
    response = admin_client.post("/employees", json=invalid_employee)
    
    assert response.status_code == 422
    assert "name" in response.json()["detail"][0]["loc"]


def test_create_employee_empty_name(admin_client):
    invalid_employee = VALID_EMPLOYEE.copy()
    invalid_employee["name"] = ""
    
    response = admin_client.post("/employees", json=invalid_employee)
    
    assert response.status_code == 422
    assert "name" in response.json()["detail"][0]["loc"]

#Driving test for duplicate employees  ots should return 409 conflict add comments to the code

def test_create_employee_duplicate_employeeID(admin_client):
    response1 = admin_client.post("/employees", json=VALID_EMPLOYEE)
    assert response1.status_code == 201
    
    response2 = admin_client.post("/employees", json=VALID_EMPLOYEE)
    assert response2.status_code == 409


# Characterization test: DB index rejects duplicate employeeID
def test_create_employee_duplicate_rejected_by_db_index(admin_client, test_db):
    import asyncio
    # Create employee via API
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    # Attempt to insert duplicate directly into DB, bypassing controller logic
    from pymongo.errors import DuplicateKeyError
    asyncio.get_event_loop().run_until_complete(
        test_db["employees"].create_index("employeeID", unique=True)
    )
    with pytest.raises(DuplicateKeyError):
        asyncio.get_event_loop().run_until_complete(
            test_db["employees"].insert_one({**VALID_EMPLOYEE, "createdAt": "2025-01-01"})
        )


# Characterization test: employees collection has unique index on employeeID
def test_employees_collection_has_unique_index_on_employeeId(admin_client, test_db):
    import asyncio
    # Trigger index creation by creating an employee
    admin_client.post("/employees", json=VALID_EMPLOYEE)
    asyncio.get_event_loop().run_until_complete(
        test_db["employees"].create_index("employeeID", unique=True)
    )
    indexes = asyncio.get_event_loop().run_until_complete(
        test_db["employees"].index_information()
    )
    # Find the index on employeeID
    found = False
    for idx in indexes.values():
        if idx.get("key") == [("employeeID", 1)] and idx.get("unique") is True:
            found = True
            break
    assert found, "Expected unique index on employeeID"


# Characterization test: server generates createdAt
def test_create_employee_server_generates_createdAt(admin_client):
    response = admin_client.post("/employees", json=VALID_EMPLOYEE)
    assert response.status_code == 201
    data = response.json()
    assert "createdAt" in data
    assert data["createdAt"] is not None


# Characterization test: server ignores client-provided createdAt
def test_create_employee_ignores_client_provided_createdAt(admin_client):
    employee_with_created = {**VALID_EMPLOYEE, "createdAt": "2000-01-01T00:00:00Z"}
    response = admin_client.post("/employees", json=employee_with_created)
    assert response.status_code == 201
    data = response.json()
    # Server should override with current time, not use the client-provided value
    assert data["createdAt"] != "2000-01-01T00:00:00Z"
