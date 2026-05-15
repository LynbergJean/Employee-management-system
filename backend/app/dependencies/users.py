from fastapi import Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.repository.utils import UserRepository
from app.db.mongo_db import get_database

async def get_user_db() -> AsyncIOMotorDatabase:
    return await get_database()

async def get_user_repository(db: AsyncIOMotorDatabase = Depends(get_database)) -> UserRepository:
    return UserRepository(db)