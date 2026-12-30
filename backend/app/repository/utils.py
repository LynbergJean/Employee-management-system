from typing import Optional
from pymongo.errors import DuplicateKeyError
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models.user import UserInDB, ActivityLogEntry
from app.core.exceptions import DuplicateEmailError


class UserRepository:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["users"]

    async def create_user(self, user: UserInDB) -> str:
        existing_user = await self.collection.find_one({"email": user.email})
        if existing_user is not None:
            raise DuplicateEmailError("Email already registered")
        try:
            result = await self.collection.insert_one(user.model_dump())
        except DuplicateKeyError:
            raise DuplicateEmailError("Email already registered")
        return str(result.inserted_id)

    async def find_user_by_email(self, email: str) -> Optional[UserInDB]:
        user_data = await self.collection.find_one({"email": email})
        if user_data is None:
            return None
        return UserInDB(**user_data)

    async def find_user_in_workspace(self, email: str, workspace_id: str) -> Optional[UserInDB]:
        user_data = await self.collection.find_one({"email": email, "workspace_id": workspace_id})
        if user_data is None:
            return None
        return UserInDB(**user_data)

    async def list_users_in_workspace(self, workspace_id: str) -> list[UserInDB]:
        docs = await self.collection.find({"workspace_id": workspace_id}).sort("createdAt", 1).to_list(length=500)
        return [UserInDB(**d) for d in docs]

    async def set_permissions(self, email: str, workspace_id: str, permissions: list[str]) -> None:
        await self.collection.update_one(
            {"email": email, "workspace_id": workspace_id},
            {"$set": {"permissions": permissions}},
        )

    async def delete_user(self, email: str, workspace_id: str) -> bool:
        result = await self.collection.delete_one({"email": email, "workspace_id": workspace_id})
        return result.deleted_count == 1

    async def append_activity_log(self, email: str, entry: ActivityLogEntry | dict) -> None:
        if isinstance(entry, ActivityLogEntry):
            entry = entry.model_dump()
        await self.collection.update_one({"email": email}, {"$push": {"activity_logs": entry}})
