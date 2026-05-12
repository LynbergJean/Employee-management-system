from motor.motor_asyncio import AsyncIOMotorClient
from app.core.settings import settings

_client: AsyncIOMotorClient | None = None
_test_client: AsyncIOMotorClient | None = None


async def get_client() -> AsyncIOMotorClient:
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(settings.MONGO_URL)
    return _client


async def get_db():
    client = await get_client()
    return client[settings.DB_NAME]


async def get_test_client() -> AsyncIOMotorClient:
    global _test_client
    if _test_client is None:
        _test_client = AsyncIOMotorClient(settings.MONGO_URL)
    return _test_client


async def get_test_db():
    client = await get_test_client()
    return client[settings.MONGO_TEST_DB_NAME]
