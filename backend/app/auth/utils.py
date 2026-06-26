#this is where encryption decryptio will happen
#this is where other auth related utils will be placed

import datetime

from passlib.context import CryptContext
from jose import JWTError, jwt
from fastapi import HTTPException, status
from app.core.settings import settings
from datetime import timedelta, timezone

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto",bcrypt__rounds=settings.BCRYPT_ROUNDS)

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(user_id: str, role: str) -> str:
    #sub is the subject and in this case it is the email of the user, role is the role of the user and exp is the expiration time of the token
    payload = {"sub": user_id,
                "role": role,
                "exp": datetime.datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
                "iat": datetime.datetime.now(timezone.utc)
                
                }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.ALGORITHM)
    return token


def decode_access_token(token: str) -> dict:
    payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.ALGORITHM])
    return payload 


_CREDENTIALS_EXCEPTION = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"}
)


def get_current_user_email(token: str) -> str:
    try:
        payload = decode_access_token(token)
        email = payload.get("sub")
        if email is None:
            raise _CREDENTIALS_EXCEPTION
        return email
    except JWTError:
        raise _CREDENTIALS_EXCEPTION
