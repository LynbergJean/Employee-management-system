from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Values that have shipped in this repo's docs or code. A key anyone can read
# lets anyone sign their own admin token, so these are refused outright.
KNOWN_PUBLIC_KEYS = {"my-secret-key", "change-me", "changeme", "secret"}
MIN_SECRET_LENGTH = 32


class Settings(BaseSettings):
    # extra="ignore" so an old .env that still has SECRET_KEY keeps working
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_ENV: str
    APP_NAME: str
    MONGO_URL: str
    DB_NAME: str
    MONGO_TEST_DB_NAME: str

    # security settings
    # Required, with no default: the app refuses to start without a real key.
    # Make one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
    JWT_SECRET_KEY: str = Field(repr=False)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    # 12 is the usual production cost. The tests lower it to 4 to run fast.
    BCRYPT_ROUNDS: int = Field(default=12, ge=4, le=31)

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def secret_must_be_private_and_long(cls, value: str) -> str:
        if value.strip().lower() in KNOWN_PUBLIC_KEYS:
            raise ValueError("JWT_SECRET_KEY is a placeholder. Set it to a long random value.")
        if len(value) < MIN_SECRET_LENGTH:
            raise ValueError(f"JWT_SECRET_KEY must be at least {MIN_SECRET_LENGTH} characters.")
        return value


settings = Settings()
