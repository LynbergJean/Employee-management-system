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

def create_access_token(email: str) -> str:
    # sub is the user's email. Permissions are not in the token on purpose:
    # they're read from the database on every request, so a change applies
    # right away instead of when the token runs out.
    now = datetime.datetime.now(timezone.utc)
    payload = {
        "sub": email,
        "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        "iat": now,
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.ALGORITHM)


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
