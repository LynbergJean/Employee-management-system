import os
#this should be present to ensure settings are loaded before any imports that rely on them  
os.environ.setdefault("BCRYPT_ROUNDS","4")
os.environ.setdefault("JWT_SECRET_KEY", "test-only-jwt-key-not-used-anywhere-else-0123456789")

import pytest
import asyncio
from fastapi.testclient import TestClient
from mongomock_motor import AsyncMongoMockClient
from app.main import app
from app.core.settings import settings
from app.core.rate_limiter import reset_rate_limits
from app.dependencies import get_employee_db


ADMIN_USER = {"name": "Admin User", "email": "admin@test.com", "password": "adminpass123"}
REGULAR_USER = {"name": "Regular User", "email": "user@test.com", "password": "userpass123"}


@pytest.fixture(autouse=True)
def clear_rate_limits():
    reset_rate_limits()
    yield
    reset_rate_limits()


@pytest.fixture()
def test_db():
    client = AsyncMongoMockClient()
    return client[settings.MONGO_TEST_DB_NAME]


@pytest.fixture()
def client(test_db):
    async def override_get_employee_db():
        return test_db

    app.dependency_overrides[get_employee_db] = override_get_employee_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def auth_admin_token(client, test_db):
    # register
    client.post("/auth/register", json=ADMIN_USER)
    # promote to admin directly in test_db
    asyncio.get_event_loop().run_until_complete(
        test_db.users.update_one({"email": ADMIN_USER["email"]}, {"$set": {"role": "admin"}})
    )
    # login to get token with admin role
    response = client.post("/auth/login", json=ADMIN_USER)
    return response.json()["access_token"]


@pytest.fixture()
def auth_user_token(client):
    # register and login as regular user
    client.post("/auth/register", json=REGULAR_USER)
    response = client.post("/auth/login", json=REGULAR_USER)
    return response.json()["access_token"]


@pytest.fixture()
def admin_client(client, auth_admin_token):
    client.headers.update({"Authorization": f"Bearer {auth_admin_token}"})
    yield client
    client.headers.pop("Authorization", None)


@pytest.fixture()
def auth_client(client, auth_user_token):
    client.headers.update({"Authorization": f"Bearer {auth_user_token}"})
    yield client
    client.headers.pop("Authorization", None)
