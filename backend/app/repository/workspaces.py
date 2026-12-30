from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models.user import now_utc


class WorkspaceRepository:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["workspaces"]

    async def create_workspace(self, workspace_id: str, name: str, owner_email: str) -> None:
        await self.collection.insert_one(
            {"workspace_id": workspace_id, "name": name, "owner_email": owner_email, "createdAt": now_utc()}
        )

    async def find_workspace(self, workspace_id: str) -> Optional[dict]:
        return await self.collection.find_one({"workspace_id": workspace_id})
