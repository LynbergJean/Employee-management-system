from fastapi import Depends, HTTPException, Request, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from jose import JWTError
from app.repository.utils import UserRepository
from app.models.user import UserInDB, UserRole
from app.db.mongo_db import get_db
from app.auth.utils import decode_access_token, _CREDENTIALS_EXCEPTION


async def get_user_db() -> AsyncIOMotorDatabase:
    return await get_db()


async def get_user_repository(db: AsyncIOMotorDatabase = Depends(get_user_db)) -> UserRepository:
    return UserRepository(db)


async def get_current_user(request: Request, user_repo: UserRepository = Depends(get_user_repository)) -> UserInDB:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise _CREDENTIALS_EXCEPTION
    token = auth_header.split(" ")[1]
    try:
        payload = decode_access_token(token)
        email: str = payload.get("sub")
        if email is None:
            raise _CREDENTIALS_EXCEPTION
        user = await user_repo.find_user_by_email(email)
        if user is None:
            raise _CREDENTIALS_EXCEPTION
        return user
    except JWTError:
        raise _CREDENTIALS_EXCEPTION


def require_role(required_role: UserRole):
    def role_checker(current_user: UserInDB = Depends(get_current_user)) -> UserInDB:
        if current_user.role != required_role:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return current_user
    return role_checker
