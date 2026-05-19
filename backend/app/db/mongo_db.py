from motor.motor_asyncio import AsyncIOMotorClient
from app.core.settings import settings


async def get_client() -> AsyncIOMotorClient:
    return AsyncIOMotorClient(settings.MONGO_URL)


async def get_db():
    client = await get_client()
    return client[settings.DB_NAME]


async def get_test_client() -> AsyncIOMotorClient:
    return AsyncIOMotorClient(settings.MONGO_URL)


async def get_test_db():
    client = await get_test_client()
    return client[settings.MONGO_TEST_DB_NAME]


async def ensure_indexes():
    db = await get_db()
    await db["employees"].create_index("employeeID", unique=True)
    await db["users"].create_index("email", unique=True)


async def close_client():
    client = await get_client()
    client.close()
