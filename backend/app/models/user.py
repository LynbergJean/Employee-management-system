from datetime import datetime, timezone
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field

# What an account is allowed to do. Each one is a separate switch an admin
# can turn on or off for anyone in their workspace.
Permission = Literal[
    "employees:read",
    "employees:create",
    "employees:update",
    "employees:delete",
    "users:manage",
]
ALL_PERMISSIONS: list[str] = [
    "employees:read",
    "employees:create",
    "employees:update",
    "employees:delete",
    "users:manage",
]
# A new login gets this unless the admin picks something else.
DEFAULT_MEMBER_PERMISSIONS: list[str] = ["employees:read"]


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def log_entry(action: str, detail: str) -> dict:
    return {"action": action, "detail": detail, "timestamp": now_utc()}


def clean_permissions(permissions: list[str]) -> list[str]:
    """Drop duplicates and keep a stable order, so stored lists are easy to compare."""
    wanted = set(permissions)
    return [p for p in ALL_PERMISSIONS if p in wanted]


class UserRegister(BaseModel):
    name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=6)
    # Optional. Defaults to "<name>'s workspace".
    workspace_name: Optional[str] = Field(default=None, max_length=80)


class UserInDB(BaseModel):
    name: str = ""
    email: EmailStr
    hashed_password: str
    workspace_id: str = ""
    permissions: list[str] = Field(default_factory=list)
    # The person who signed up and created the workspace. Nobody else can
    # change their permissions or remove them.
    is_owner: bool = False
    createdAt: Optional[datetime] = None
    activity_logs: list = Field(default_factory=list)

    def can(self, permission: str) -> bool:
        return permission in self.permissions


class WorkspaceInfo(BaseModel):
    id: str
    name: str


class UserResponse(BaseModel):
    id: str
    name: str = ""
    email: EmailStr
    permissions: list[str] = Field(default_factory=list)
    is_owner: bool = False
    workspace: Optional[WorkspaceInfo] = None
    activity_logs: list = Field(default_factory=list)


class ActivityLogEntry(BaseModel):
    action: str
    detail: str = ""
    timestamp: Optional[datetime] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# Managing the logins inside a workspace

class MemberCreate(BaseModel):
    name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=6)
    permissions: list[Permission] = Field(default_factory=lambda: list(DEFAULT_MEMBER_PERMISSIONS))


class PermissionsUpdate(BaseModel):
    permissions: list[Permission]


class MemberResponse(BaseModel):
    name: str = ""
    email: EmailStr
    permissions: list[str] = Field(default_factory=list)
    is_owner: bool = False
    createdAt: Optional[datetime] = None
