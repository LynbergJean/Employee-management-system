#employees request and response pattern
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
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
    employeeID: Optional[str] = Field(default=None, examples=["emp12345"])
    name: Optional[str] = Field(default=None, examples=["Jane Doe"])
    email: Optional[EmailStr] = Field(default=None, examples=["jane.doe@company.com"])
    department: Optional[str] = Field(default=None, examples=["Engineering"])
    role: Optional[str] = Field(default=None, examples=["Backend Developer"])
    status: Optional[str] = Field(default=None, examples=["Active"])
    createdAt: Optional[datetime] = Field(default=None, examples=["2025-01-15T09:00:00Z"])


class EmployeeResponse(BaseModel):
    employeeID: str
    name: str
    email: EmailStr
    department: str
    role: str
    status: str
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), examples=["2025-01-15T09:00:00Z"])