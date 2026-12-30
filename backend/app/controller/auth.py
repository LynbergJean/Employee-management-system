from uuid import uuid4
from fastapi import HTTPException, status
from app.models.user import (
    ALL_PERMISSIONS, LoginRequest, LoginResponse, UserInDB, UserRegister, UserResponse,
    WorkspaceInfo, log_entry, now_utc,
)
from app.repository.utils import UserRepository
from app.repository.workspaces import WorkspaceRepository
from app.core.exceptions import DuplicateEmailError
from app.auth.utils import hash_password, verify_password, create_access_token

EMAIL_TAKEN = "Email already registered"


class AuthController:
    def __init__(self, repository: UserRepository, workspaces: WorkspaceRepository):
        self.repository = repository
        self.workspaces = workspaces

    async def register_public(self, payload: UserRegister) -> UserResponse:
        """Anyone who signs up gets a new, empty workspace and every permission in it."""
        if await self.repository.find_user_by_email(payload.email):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN)

        workspace_id = uuid4().hex
        workspace_name = (payload.workspace_name or "").strip() or f"{payload.name}'s workspace"
        user = UserInDB(
            name=payload.name,
            email=payload.email,
            hashed_password=hash_password(payload.password),
            workspace_id=workspace_id,
            permissions=list(ALL_PERMISSIONS),
            is_owner=True,
            createdAt=now_utc(),
        )
        user.activity_logs.append(log_entry("register", f"Created the workspace {workspace_name}"))
        try:
            user_id = await self.repository.create_user(user)
        except DuplicateEmailError:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN)
        # Made after the user, so a failed sign-up never leaves an empty workspace behind.
        await self.workspaces.create_workspace(workspace_id, workspace_name, payload.email)

        return UserResponse(
            id=user_id,
            name=user.name,
            email=user.email,
            permissions=user.permissions,
            is_owner=True,
            workspace=WorkspaceInfo(id=workspace_id, name=workspace_name),
        )

    async def login_user(self, payload: LoginRequest) -> LoginResponse:
        user = await self.repository.find_user_by_email(payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
        return LoginResponse(access_token=create_access_token(user.email), token_type="bearer")

    async def me(self, current_user: UserInDB) -> UserResponse:
        workspace = await self.workspaces.find_workspace(current_user.workspace_id) if current_user.workspace_id else None
        return UserResponse(
            id=str(current_user.email),
            name=current_user.name,
            email=current_user.email,
            permissions=current_user.permissions,
            is_owner=current_user.is_owner,
            workspace=WorkspaceInfo(id=workspace["workspace_id"], name=workspace["name"]) if workspace else None,
            activity_logs=current_user.activity_logs,
        )
