from sqlalchemy.orm import Session

from models import Notification


def list_for_user(db: Session, user_id: int, limit: int = 30) -> list[Notification]:
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )


def unread_count(db: Session, user_id: int) -> int:
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .count()
    )


def create(db: Session, user_id: int, message: str, task_id: int | None = None) -> Notification:
    notif = Notification(user_id=user_id, message=message, task_id=task_id)
    db.add(notif)
    db.commit()
    return notif


def mark_read(db: Session, notif: Notification):
    notif.is_read = True
    db.commit()


def mark_all_read(db: Session, user_id: int):
    db.query(Notification).filter(
        Notification.user_id == user_id, Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
