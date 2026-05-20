import pytest
from app.core.rate_limiter import reset_rate_limits, LOGIN_RATE_LIMIT, REGISTER_RATE_LIMIT, WINDOW_SECONDS

VALID_USER = {"name": "Test User", "email": "ratelimit@test.com", "password": "password123"}
LOGIN_CREDS = {"email": "ratelimit@test.com", "password": "password123"}


@pytest.fixture(autouse=True)
def rate_limit_key():
    """Reset rate limit store before each test to ensure clean state."""
    reset_rate_limits()
    yield
    reset_rate_limits()


def test_login_rate_limit_returns_429_after_threshold(client):
    for _ in range(LOGIN_RATE_LIMIT):
        response = client.post("/auth/login", json=LOGIN_CREDS)
        assert response.status_code != 429

    response = client.post("/auth/login", json=LOGIN_CREDS)
    assert response.status_code == 429


def test_login_rate_limit_response_has_retry_after_header(client):
    for _ in range(LOGIN_RATE_LIMIT):
        client.post("/auth/login", json=LOGIN_CREDS)

    response = client.post("/auth/login", json=LOGIN_CREDS)
    assert response.status_code == 429
    assert "Retry-After" in response.headers
    assert int(response.headers["Retry-After"]) > 0


def test_login_rate_limit_valid_user_blocked_too(client):
    # Register a valid user
    client.post("/auth/register", json=VALID_USER)

    # Exhaust rate limit with invalid attempts
    for _ in range(LOGIN_RATE_LIMIT):
        client.post("/auth/login", json={"email": "wrong@test.com", "password": "wrong"})

    # Valid user is also blocked
    response = client.post("/auth/login", json=LOGIN_CREDS)
    assert response.status_code == 429


def test_register_rate_limit_returns_429_after_threshold(client):
    for i in range(REGISTER_RATE_LIMIT):
        client.post("/auth/register", json={"name": f"User {i}", "email": f"user{i}@test.com", "password": "password123"})

    response = client.post("/auth/register", json={"name": "Extra", "email": "extra@test.com", "password": "password123"})
    assert response.status_code == 429


def test_health_endpoint_not_rate_limited(client):
    # Exhaust login rate limit
    for _ in range(LOGIN_RATE_LIMIT + 5):
        client.post("/auth/login", json=LOGIN_CREDS)

    # Health endpoint should still work
    response = client.get("/health")
    assert response.status_code == 200


def test_get_employees_not_blocked_by_login_rate_limit(auth_client):
    # Exhaust login rate limit
    reset_rate_limits()
    for _ in range(LOGIN_RATE_LIMIT + 5):
        auth_client.post("/auth/login", json=LOGIN_CREDS)

    # GET employees should still work
    response = auth_client.get("/employees")
    assert response.status_code == 200
