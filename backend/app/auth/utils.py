#this is where encryption decryptio will happen
#this is where other auth related utils will be placed

import datetime

from passlib.context import CryptContext
from jose import JWTError, jwt
from app.core.settings import settings
from datetime import timedelta, timezone

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto",bcrypt__rounds=settings.BCRYPT_ROUNDS)

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(user_id: str, role: str) -> str:
    payload = {"sub": user_id,
                "role": role,
                "exp": datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
                "iat": datetime.now(timezone.utc)
                
                }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.ALGORITHM)
    return token