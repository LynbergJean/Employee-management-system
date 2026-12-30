from fastapi import HTTPException, status
from app.models.employees import EmployeeCreate, EmployeeUpdate, EmployeeResponse
from app.repository.employees import EmployeeRepository


class EmployeeController:
    def __init__(self, repository: EmployeeRepository):
        self.repository = repository

    async def create_employee(self, workspace_id: str, payload: EmployeeCreate) -> EmployeeResponse:
        existing = await self.repository.find_by_employee_id(workspace_id, payload.employeeID)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Employee with this employeeID already exists"
            )
        employee = await self.repository.create_employee(workspace_id, payload)
        return EmployeeResponse(**employee)

    async def get_all_employees(self, workspace_id: str) -> list[EmployeeResponse]:
        employees = await self.repository.get_all_employees(workspace_id)
        return [EmployeeResponse(**e) for e in employees]

    async def get_employee_by_id(self, workspace_id: str, employee_id: str) -> EmployeeResponse:
        employee = await self.repository.find_by_employee_id(workspace_id, employee_id)
        if not employee:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee not found"
            )
        return EmployeeResponse(**employee)

    async def update_employee(self, workspace_id: str, employee_id: str, payload: EmployeeUpdate) -> EmployeeResponse:
        existing = await self.repository.find_by_employee_id(workspace_id, employee_id)
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee not found"
            )
        updates = payload.model_dump(exclude_none=True)
        updated = await self.repository.update_employee(workspace_id, employee_id, updates)
        return EmployeeResponse(**updated)

    async def delete_employee(self, workspace_id: str, employee_id: str) -> None:
        existing = await self.repository.find_by_employee_id(workspace_id, employee_id)
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee not found"
            )
        await self.repository.delete_employee(workspace_id, employee_id)
