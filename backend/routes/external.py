from fastapi import APIRouter, Depends

from models import User
from services.external_service import fetch_external_users
from utils.deps import get_current_user

router = APIRouter(prefix="/api/external", tags=["external"])


@router.get("/users")
async def external_users(user: User = Depends(get_current_user)):
    return await fetch_external_users()
