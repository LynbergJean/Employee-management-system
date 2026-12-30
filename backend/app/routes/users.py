from fastapi import APIRouter, Depends, status
from app.models.user import MemberCreate, MemberResponse, PermissionsUpdate, UserInDB
from app.controller.users import UserAdminController
from app.dependencies import get_user_admin_controller, require_permission

router = APIRouter(prefix="/users", tags=["users"])
manage_users = require_permission("users:manage")


@router.get("", response_model=list[MemberResponse])
async def list_users(actor: UserInDB = Depends(manage_users), controller: UserAdminController = Depends(get_user_admin_controller)):
    return await controller.list_members(actor)


@router.post("", response_model=MemberResponse, status_code=status.HTTP_201_CREATED)
async def create_user(payload: MemberCreate, actor: UserInDB = Depends(manage_users), controller: UserAdminController = Depends(get_user_admin_controller)):
    return await controller.create_member(actor, payload)


@router.put("/{email}/permissions", response_model=MemberResponse)
async def set_permissions(email: str, payload: PermissionsUpdate, actor: UserInDB = Depends(manage_users), controller: UserAdminController = Depends(get_user_admin_controller)):
    return await controller.set_permissions(actor, email, payload)


@router.delete("/{email}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_user(email: str, actor: UserInDB = Depends(manage_users), controller: UserAdminController = Depends(get_user_admin_controller)) -> None:
    await controller.remove_member(actor, email)
