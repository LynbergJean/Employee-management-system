from fastapi import APIRouter, Depends, status
from app.models.user import UserCreate, UserRegister, UserInDB, UserResponse, LoginRequest, LoginResponse
from app.controller.auth import AuthController
from app.dependencies import get_auth_controller, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register_user(payload: UserRegister, controller: AuthController = Depends(get_auth_controller)) -> UserResponse:
    return await controller.register_public(payload)


@router.post("/login", response_model=LoginResponse, status_code=status.HTTP_200_OK)
async def login_user(payload: LoginRequest, controller: AuthController = Depends(get_auth_controller)) -> LoginResponse:
    return await controller.login_user(payload)


@router.get("/me", response_model=UserResponse, status_code=status.HTTP_200_OK)
async def get_me(current_user: UserInDB = Depends(get_current_user), controller: AuthController = Depends(get_auth_controller)) -> UserResponse:
    return await controller.me(current_user)
