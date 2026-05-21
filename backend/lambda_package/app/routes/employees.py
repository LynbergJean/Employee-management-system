from fastapi import APIRouter, Depends, status
from app.models.employees import EmployeeCreate, EmployeeUpdate, EmployeeResponse
from app.models.user import UserInDB
from app.controller.employees import EmployeeController
from app.dependencies import get_employee_controller, get_current_user, require_role

router = APIRouter(prefix="/employees", tags=["employees"])


@router.post("", status_code=status.HTTP_201_CREATED, response_model=EmployeeResponse)
async def create_employee(payload: EmployeeCreate, current_user: UserInDB = Depends(require_role("admin")), controller: EmployeeController = Depends(get_employee_controller)) -> EmployeeResponse:
    return await controller.create_employee(payload)


@router.get("", status_code=status.HTTP_200_OK, response_model=list[EmployeeResponse])
async def get_all_employees(current_user: UserInDB = Depends(get_current_user), controller: EmployeeController = Depends(get_employee_controller)) -> list[EmployeeResponse]:
    return await controller.get_all_employees()


@router.get("/{employee_id}", status_code=status.HTTP_200_OK, response_model=EmployeeResponse)
async def get_employee_by_id(employee_id: str, current_user: UserInDB = Depends(get_current_user), controller: EmployeeController = Depends(get_employee_controller)) -> EmployeeResponse:
    return await controller.get_employee_by_id(employee_id)


@router.put("/{employee_id}", status_code=status.HTTP_200_OK, response_model=EmployeeResponse)
async def update_employee(employee_id: str, payload: EmployeeUpdate, current_user: UserInDB = Depends(require_role("admin")), controller: EmployeeController = Depends(get_employee_controller)) -> EmployeeResponse:
    return await controller.update_employee(employee_id, payload)


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_employee(employee_id: str, current_user: UserInDB = Depends(require_role("admin")), controller: EmployeeController = Depends(get_employee_controller)) -> None:
    await controller.delete_employee(employee_id)
