from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongo_db import get_db
from app.repository.employees import EmployeeRepository
from app.repository.utils import UserRepository
from app.controller.employees import EmployeeController
from app.controller.auth import AuthController
from app.auth.utils import get_current_user_email, _CREDENTIALS_EXCEPTION
from app.models.user import UserInDB

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


async def get_employee_db() -> AsyncIOMotorDatabase:
    return await get_db()


async def get_employee_repository(db: AsyncIOMotorDatabase = Depends(get_employee_db)) -> EmployeeRepository:
    return EmployeeRepository(db)


async def get_employee_controller(repo: EmployeeRepository = Depends(get_employee_repository)) -> EmployeeController:
    return EmployeeController(repo)


async def get_auth_repository(db: AsyncIOMotorDatabase = Depends(get_employee_db)) -> UserRepository:
    return UserRepository(db)


async def get_auth_controller(repo: UserRepository = Depends(get_auth_repository)) -> AuthController:
    return AuthController(repo)


async def get_current_user(token: str = Depends(oauth2_scheme), repo: UserRepository = Depends(get_auth_repository)) -> UserInDB:
    email = get_current_user_email(token)
    user = await repo.find_user_by_email(email)
    if user is None:
        raise _CREDENTIALS_EXCEPTION
    return user


def require_role(required_role: str):
    def role_checker(current_user: UserInDB = Depends(get_current_user)) -> UserInDB:
        if current_user.role != required_role:
            from fastapi import HTTPException, status
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return current_user
    return role_checker
