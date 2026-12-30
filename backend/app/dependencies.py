from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.db.mongo_db import get_db
from app.repository.employees import EmployeeRepository
from app.repository.utils import UserRepository
from app.repository.workspaces import WorkspaceRepository
from app.controller.employees import EmployeeController
from app.controller.auth import AuthController
from app.controller.users import UserAdminController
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


async def get_workspace_repository(db: AsyncIOMotorDatabase = Depends(get_employee_db)) -> WorkspaceRepository:
    return WorkspaceRepository(db)


async def get_auth_controller(
    repo: UserRepository = Depends(get_auth_repository),
    workspaces: WorkspaceRepository = Depends(get_workspace_repository),
) -> AuthController:
    return AuthController(repo, workspaces)


async def get_user_admin_controller(repo: UserRepository = Depends(get_auth_repository)) -> UserAdminController:
    return UserAdminController(repo)


async def get_current_user(token: str = Depends(oauth2_scheme), repo: UserRepository = Depends(get_auth_repository)) -> UserInDB:
    email = get_current_user_email(token)
    user = await repo.find_user_by_email(email)
    if user is None:
        raise _CREDENTIALS_EXCEPTION
    return user


def require_permission(permission: str):
    """Checks the permission stored in the database, never one claimed in the token."""
    def permission_checker(current_user: UserInDB = Depends(get_current_user)) -> UserInDB:
        if not current_user.can(permission):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return current_user
    return permission_checker
