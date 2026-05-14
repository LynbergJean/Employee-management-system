#employees request and response pattern
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, model_validator
from datetime import datetime, timezone


class Employee(BaseModel):
    employeeID: str
    name: str
    email: EmailStr
    department: str
    role: str
    status: str = "Active"
    createdAt: datetime


class EmployeeCreate(BaseModel):
    employeeID: str = Field(..., examples=["emp12345"])
    name: str = Field(..., min_length=2, examples=["Jane Doe"])
    email: EmailStr = Field(..., examples=["jane.doe@company.com"])
    department: str = Field(..., examples=["Engineering"])
    role: str = Field(..., examples=["Backend Developer"])
    status: str = Field(default="Active", examples=["Active"])
    #we have this because we want to know the time the employee was created at
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), examples=["2025-01-15T09:00:00Z"])


class EmployeeUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, examples=["Jane Doe"])
    email: Optional[EmailStr] = Field(default=None, examples=["jane.doe@company.com"])
    department: Optional[str] = Field(default=None, examples=["Engineering"])
    role: Optional[str] = Field(default=None, examples=["Backend Developer"])
    status: Optional[str] = Field(default=None, examples=["Active"])
    updatedAt: Optional[datetime] = Field(default_factory=lambda: datetime.now(timezone.utc), examples=["2025-01-15T09:00:00Z"])

    @model_validator(mode="before")
    @classmethod
    def at_least_one_field(cls, values):
        updatable = {"name", "email", "department", "role", "status"}
        if not any(k in values and values[k] is not None for k in updatable):
            raise ValueError("At least one field must be provided for update")
        return values


class EmployeeResponse(BaseModel):
    employeeID: str
    name: str
    email: EmailStr
    department: str
    role: str
    status: str
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), examples=["2025-01-15T09:00:00Z"])
    updatedAt: Optional[datetime] = Field(default=None, examples=["2025-01-15T09:00:00Z"])