from app.models.employees import EmployeeCreate, EmployeeResponse
from app.repository.employees import EmployeeRepository


class EmployeeController:
    def __init__(self, repository: EmployeeRepository):
        self.repository = repository

    async def create_employee(self, payload: EmployeeCreate) -> EmployeeResponse:
        employee = await self.repository.create_employee(payload)
        return EmployeeResponse(**employee)
