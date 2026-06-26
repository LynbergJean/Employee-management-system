import pytest

VALID_USER = {"name": "Test User", "email":"test@example.com", "password":"password123"}

@pytest.fixture
def auth_token(client):
    client.post("/auth/register", json=VALID_USER)
    response = client.post("/auth/login", json=VALID_USER)
    return response.json()["access_token"]

def test_get_me_with_valid_token_user_info(client, auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = client.get("/auth/me", headers = headers )
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert data["email"] == VALID_USER["email"]
    assert "password" not in data
    assert "hashed_password" not in data