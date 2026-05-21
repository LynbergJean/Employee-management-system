from datetime import datetime, timezone
from typing import Optional
from pymongo.errors import DuplicateKeyError
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models.employees import EmployeeCreate


class EmployeeRepository:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def create_employee(self, payload: EmployeeCreate) -> dict:
        employee = payload.model_dump()
        employee["createdAt"] = datetime.now(timezone.utc)
        try:
            result = await self.db["employees"].insert_one(employee)
        except DuplicateKeyError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Employee with this employeeID already exists"
            )
        employee["id"] = str(result.inserted_id)
        return employee

    async def get_all_employees(self) -> list[dict]:
        return await self.db["employees"].find().to_list(length=100)

    async def find_by_employee_id(self, employee_id: str) -> Optional[dict]:
        return await self.db["employees"].find_one({"employeeID": employee_id})

    async def update_employee(self, employee_id: str, payload: dict) -> Optional[dict]:
        payload["updatedAt"] = datetime.now(timezone.utc)
        return await self.db["employees"].find_one_and_update(
            {"employeeID": employee_id},
            {"$set": payload},
            return_document=True
        )

    async def delete_employee(self, employee_id: str) -> bool:
        result = await self.db["employees"].delete_one({"employeeID": employee_id})
        return result.deleted_count == 1
