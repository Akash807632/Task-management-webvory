from sqlalchemy.orm import Session

from models import ActivityLog


def log(db: Session, user_id: int | None, action: str, details: str = "", task_id: int | None = None):
    entry = ActivityLog(user_id=user_id, task_id=task_id, action=action, details=details)
    db.add(entry)
    db.commit()
