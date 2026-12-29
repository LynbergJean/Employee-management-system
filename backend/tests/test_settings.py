import datetime

import pytest
from jose import jwt
from pydantic import ValidationError

from app.core.settings import Settings
from tests.conftest import REGULAR_USER

REQUIRED = {
    "APP_ENV": "test",
    "APP_NAME": "EMS",
    "MONGO_URL": "mongodb://localhost:27017",
    "DB_NAME": "ems_db",
    "MONGO_TEST_DB_NAME": "ems_test_db",
}
GOOD_KEY = "a-long-random-value-that-is-only-used-in-this-test-0123456789"


def make_settings(monkeypatch, **values):
    """Build settings from these values only: no .env file, no outside env vars."""
    for name in ("JWT_SECRET_KEY", "BCRYPT_ROUNDS"):
        monkeypatch.delenv(name, raising=False)
    return Settings(_env_file=None, **{**REQUIRED, **values})


def test_refuses_to_start_without_a_signing_key(monkeypatch):
    with pytest.raises(ValidationError, match="JWT_SECRET_KEY"):
        make_settings(monkeypatch)


@pytest.mark.parametrize("key", ["my-secret-key", "MY-SECRET-KEY", "change-me"])
def test_refuses_a_placeholder_key(monkeypatch, key):
    with pytest.raises(ValidationError, match="placeholder"):
        make_settings(monkeypatch, JWT_SECRET_KEY=key)


def test_refuses_a_short_key(monkeypatch):
    with pytest.raises(ValidationError, match="at least 32"):
        make_settings(monkeypatch, JWT_SECRET_KEY="x" * 31)


def test_accepts_a_long_random_key(monkeypatch):
    assert make_settings(monkeypatch, JWT_SECRET_KEY=GOOD_KEY).JWT_SECRET_KEY == GOOD_KEY


def test_key_is_hidden_when_settings_are_printed(monkeypatch):
    assert GOOD_KEY not in repr(make_settings(monkeypatch, JWT_SECRET_KEY=GOOD_KEY))


def test_password_hashing_defaults_to_production_cost(monkeypatch):
    assert make_settings(monkeypatch, JWT_SECRET_KEY=GOOD_KEY).BCRYPT_ROUNDS == 12


def test_old_settings_file_with_secret_key_still_loads(monkeypatch):
    settings = make_settings(monkeypatch, JWT_SECRET_KEY=GOOD_KEY, SECRET_KEY="left over")
    assert not hasattr(settings, "SECRET_KEY")


def test_token_signed_with_the_old_public_key_is_rejected(client, auth_user_token):
    # Before this fix, anyone could sign a token like this one and be let in
    # as any user, admins included, knowing only their email.
    now = datetime.datetime.now(datetime.timezone.utc)
    forged = jwt.encode(
        {"sub": REGULAR_USER["email"], "role": "admin", "iat": now, "exp": now + datetime.timedelta(minutes=30)},
        "my-secret-key",
        algorithm="HS256",
    )
    response = client.get("/employees", headers={"Authorization": f"Bearer {forged}"})
    assert response.status_code == 401

    # The real token for the same user still works.
    response = client.get("/employees", headers={"Authorization": f"Bearer {auth_user_token}"})
    assert response.status_code == 200
