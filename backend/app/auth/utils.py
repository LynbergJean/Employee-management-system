#this is where encryption decryptio will happen
#this is where other auth related utils will be placed

from passlib.context import CryptContext
from jose import JWTError, jwt
from app.core.settings import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto",bcrypt__rounds=settings.BCRYPT_ROUNDS)

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)