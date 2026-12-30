import logging
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.settings import settings
from app.models.user import ALL_PERMISSIONS, DEFAULT_MEMBER_PERMISSIONS, now_utc

log = logging.getLogger(__name__)

# Records made before workspaces existed all go into this one.
LEGACY_WORKSPACE_ID = "legacy"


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


async def migrate_to_workspaces(db: AsyncIOMotorDatabase) -> None:
    """Move users and employees from before workspaces into one shared workspace.

    Safe to run on every start: it only touches records that have no workspace yet.
    Old admins get every permission, and old members get read-only access.
    """
    no_workspace = {"workspace_id": {"$exists": False}}
    users, employees = db["users"], db["employees"]
    if not (await users.count_documents(no_workspace) or await employees.count_documents(no_workspace)):
        return
    await db["workspaces"].update_one(
        {"workspace_id": LEGACY_WORKSPACE_ID},
        {"$setOnInsert": {"workspace_id": LEGACY_WORKSPACE_ID, "name": "Shared workspace", "owner_email": None, "createdAt": now_utc()}},
        upsert=True,
    )
    await users.update_many(
        {**no_workspace, "role": "admin"},
        {"$set": {"workspace_id": LEGACY_WORKSPACE_ID, "permissions": ALL_PERMISSIONS, "is_owner": False}},
    )
    await users.update_many(
        no_workspace,
        {"$set": {"workspace_id": LEGACY_WORKSPACE_ID, "permissions": DEFAULT_MEMBER_PERMISSIONS, "is_owner": False}},
    )
    await employees.update_many(no_workspace, {"$set": {"workspace_id": LEGACY_WORKSPACE_ID}})


async def apply_indexes(db: AsyncIOMotorDatabase) -> None:
    employees = db["employees"]
    # Employee IDs used to be unique across the whole database. Now each
    # workspace has its own, so two companies can both have EMP0000000001.
    if "employeeID_1" in await employees.index_information():
        await employees.drop_index("employeeID_1")
    await employees.create_index([("workspace_id", 1), ("employeeID", 1)], unique=True)
    # Logins stay unique everywhere, because you sign in with just an email.
    await db["users"].create_index("email", unique=True)
    await db["users"].create_index("workspace_id")
    await db["workspaces"].create_index("workspace_id", unique=True)


async def ensure_indexes():
    db = await get_db()
    await migrate_to_workspaces(db)
    await apply_indexes(db)


async def close_client():
    client = await get_client()
    client.close()
