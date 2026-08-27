from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import User, Task
from utils.deps import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    def count(*filters):
        return db.query(Task).filter(*filters).count()

    return {
        "total": count(),
        "pending": count(Task.status == "pending"),
        "in_progress": count(Task.status == "in_progress"),
        "completed": count(Task.status == "completed"),
        "blocked": count(Task.status == "blocked"),
        "overdue": count(Task.due_date < date.today(), Task.status != "completed"),
        "my_tasks": count(Task.assigned_to == user.id),
    }
