import pytest 
VALID_USER = {"name": "Test User", "email":"test@example.com", "password":"password123"}

@pytest.fixture
def registered_user(client):
    response = client.post("/auth/register", json=VALID_USER)
    assert response.status_code == 201
    return response.json()

def test_login_user_with_valid_credentials_returns_200(client, registered_user):
    response = client.post("/auth/login", json=VALID_USER)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

