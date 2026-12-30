from fastapi import APIRouter, Depends, status
from app.models.employees import EmployeeCreate, EmployeeUpdate, EmployeeResponse
from app.models.user import UserInDB
from app.controller.employees import EmployeeController
from app.dependencies import get_employee_controller, require_permission

router = APIRouter(prefix="/employees", tags=["employees"])

# Every call works inside the caller's own workspace and nowhere else.


@router.post("", status_code=status.HTTP_201_CREATED, response_model=EmployeeResponse)
async def create_employee(payload: EmployeeCreate, current_user: UserInDB = Depends(require_permission("employees:create")), controller: EmployeeController = Depends(get_employee_controller)) -> EmployeeResponse:
    return await controller.create_employee(current_user.workspace_id, payload)


@router.get("", status_code=status.HTTP_200_OK, response_model=list[EmployeeResponse])
async def get_all_employees(current_user: UserInDB = Depends(require_permission("employees:read")), controller: EmployeeController = Depends(get_employee_controller)) -> list[EmployeeResponse]:
    return await controller.get_all_employees(current_user.workspace_id)


@router.get("/{employee_id}", status_code=status.HTTP_200_OK, response_model=EmployeeResponse)
async def get_employee_by_id(employee_id: str, current_user: UserInDB = Depends(require_permission("employees:read")), controller: EmployeeController = Depends(get_employee_controller)) -> EmployeeResponse:
    return await controller.get_employee_by_id(current_user.workspace_id, employee_id)


@router.put("/{employee_id}", status_code=status.HTTP_200_OK, response_model=EmployeeResponse)
async def update_employee(employee_id: str, payload: EmployeeUpdate, current_user: UserInDB = Depends(require_permission("employees:update")), controller: EmployeeController = Depends(get_employee_controller)) -> EmployeeResponse:
    return await controller.update_employee(current_user.workspace_id, employee_id, payload)


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_employee(employee_id: str, current_user: UserInDB = Depends(require_permission("employees:delete")), controller: EmployeeController = Depends(get_employee_controller)) -> None:
    await controller.delete_employee(current_user.workspace_id, employee_id)
