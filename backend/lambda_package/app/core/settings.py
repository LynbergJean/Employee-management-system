from pydantic_settings import BaseSettings
from pydantic import ConfigDict


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env")

    APP_ENV: str
    APP_NAME: str
    MONGO_URL: str
    DB_NAME: str
    MONGO_TEST_DB_NAME: str

    #security settings
    SECRET_KEY: str = "my-secret-key"
    JWT_SECRET_KEY: str = "my-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    BCRYPT_ROUNDS: int = 4


settings = Settings()
