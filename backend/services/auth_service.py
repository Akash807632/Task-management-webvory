from fastapi import HTTPException
from sqlalchemy.orm import Session

from models import User
from repositories import user_repo
from services import activity_service
from utils.security import hash_password, verify_password, create_token


def register(db: Session, name: str, email: str, password: str, role: str = "member") -> User:
    if user_repo.get_by_email(db, email):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = user_repo.create_user(db, name, email, hash_password(password), role)
    activity_service.log(db, user.id, "register", f"{user.name} registered")
    return user


def login(db: Session, email: str, password: str) -> tuple[User, str]:
    user = user_repo.get_by_email(db, email)
    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    activity_service.log(db, user.id, "login", f"{user.name} logged in")
    return user, create_token(user.id)
