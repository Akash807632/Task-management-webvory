from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas.auth import LoginRequest, TokenResponse
from schemas.user import UserCreate, UserOut
from services import auth_service
from utils.deps import get_current_user
from utils.security import create_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(body: UserCreate, db: Session = Depends(get_db)):
    # public registration always creates a normal member
    user = auth_service.register(db, body.name, body.email, body.password)
    return TokenResponse(access_token=create_token(user.id), user=user)


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user, token = auth_service.login(db, body.email, body.password)
    return TokenResponse(access_token=token, user=user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
