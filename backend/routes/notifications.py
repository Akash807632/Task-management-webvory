from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Notification
from repositories import notification_repo
from schemas.notification import NotificationOut
from utils.deps import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("")
def list_notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    items = notification_repo.list_for_user(db, user.id)
    return {
        "items": [NotificationOut.model_validate(n) for n in items],
        "unread": notification_repo.unread_count(db, user.id),
    }


@router.patch("/read-all", status_code=204)
def read_all(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notification_repo.mark_all_read(db, user.id)


@router.patch("/{notif_id}/read", status_code=204)
def read_one(notif_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notif = db.get(Notification, notif_id)
    if not notif or notif.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification_repo.mark_read(db, notif)
