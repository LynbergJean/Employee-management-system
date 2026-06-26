#why use literal in this


from typing import Literal
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime, timezone

#what is a pydantic model
UserRole = Literal["admin","user"]

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: UserRole = "user"


class UserRegister(BaseModel):
    name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=6)


class UserInDB(BaseModel):
    name: str = ""
    email: EmailStr
    hashed_password: str
    role: UserRole = "user"
    activity_logs: list = Field(default_factory=list)


class UserResponse(BaseModel):
    id: str
    name: str = ""
    email: EmailStr
    role: UserRole
    activity_logs: list = Field(default_factory=list)


class ActivityLogEntry(BaseModel):
    action: str
    timestamp: datetime = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
