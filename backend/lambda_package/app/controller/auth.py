from fastapi import HTTPException, status
from app.models.user import UserCreate, UserRegister, UserInDB, UserResponse, LoginRequest, LoginResponse 
from app.repository.utils import UserRepository
from app.core.exceptions import DuplicateEmailError
from app.auth.utils import hash_password, verify_password, create_access_token


class AuthController:
    def __init__(self, repository: UserRepository):
        self.repository = repository

    async def register_public(self, payload: UserRegister) -> UserResponse:
        existing = await self.repository.find_user_by_email(payload.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered"
            )
        hashed = hash_password(payload.password)
        user_in_db = UserInDB(name=payload.name, email=payload.email, hashed_password=hashed, role="user")
        user_in_db.activity_logs.append({
            "action": "register",
            "detail": f"User registered with email {payload.email}"
        })
        try:
            user_id = await self.repository.create_user(user_in_db)
        except DuplicateEmailError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered"
            )
        return UserResponse(id=user_id, name=payload.name, email=payload.email, role="user")

    async def register_user(self, payload: UserCreate) -> UserResponse:
        existing = await self.repository.find_user_by_email(payload.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered"
            )
        hashed = hash_password(payload.password)
        user_in_db = UserInDB(email=payload.email, hashed_password=hashed, role=payload.role)
        user_in_db.activity_logs.append({
            "action": "register",
            "detail": f"User registered with email {payload.email}"
        })
        try:
            user_id = await self.repository.create_user(user_in_db)
        except DuplicateEmailError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered"
            )
        return UserResponse(id=user_id, email=payload.email, role=payload.role)


    async def login_user(self, payload: LoginRequest) -> LoginResponse:
        user = await self.repository.find_user_by_email(payload.email)

        if not user or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        token = create_access_token(payload.email, user.role)
        return LoginResponse(access_token=token, token_type="bearer")

    async def me(self, current_user: UserInDB) -> UserResponse:
        user = await self.repository.find_user_by_email(current_user.email)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return UserResponse(id=str(user.email), name=user.name, email=user.email, role=user.role, activity_logs=user.activity_logs)
