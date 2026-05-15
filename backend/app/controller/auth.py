from fastapi import HTTPException, status
from app.models.user import UserCreate, UserInDB, UserResponse
from app.repository.utils import UserRepository
from app.auth.utils import hash_password


class AuthController:
    def __init__(self, repository: UserRepository):
        self.repository = repository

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
        user_id = await self.repository.create_user(user_in_db)
        return UserResponse(id=user_id, email=payload.email, role=payload.role)
