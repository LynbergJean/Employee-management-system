from pydantic_settings import BaseSettings
from pydantic import ConfigDict


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env")

    APP_ENV: str
    APP_NAME: str
    MONGO_URL: str
    DB_NAME: str
    MONGO_TEST_DB_NAME: str


settings = Settings()
