from app.models.user import UserCreate, UserInDB, UserResponse, ActivityLogEntry
from app.core.exceptions import DuplicateEmailError
from pymongo.errors import DuplicateKeyError
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase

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
    

    async def append_activity_log(self,email:str, entry:ActivityLogEntry) -> None:
        await self.collection.update_one(
            {"email": email},
            {"$push": {"activity_logs": entry.model_dump()}}
        )   