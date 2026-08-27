from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from models import Task

SORTABLE = {"title", "status", "priority", "due_date", "created_at", "updated_at"}


def get_task(db: Session, task_id: int) -> Task | None:
    return (
        db.query(Task)
        .options(joinedload(Task.assignee), joinedload(Task.creator))
        .filter(Task.id == task_id)
        .first()
    )


def list_tasks(
    db: Session,
    search: str | None = None,
    status: str | None = None,
    priority: str | None = None,
    assignee: int | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    page: int = 1,
    limit: int = 20,
):
    query = db.query(Task).options(joinedload(Task.assignee), joinedload(Task.creator))

    if search:
        like = f"%{search}%"
        query = query.filter(or_(Task.title.ilike(like), Task.description.ilike(like)))
    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)
    if assignee:
        query = query.filter(Task.assigned_to == assignee)

    total = query.count()

    if sort_by not in SORTABLE:
        sort_by = "created_at"
    column = getattr(Task, sort_by)
    query = query.order_by(column.asc() if sort_order == "asc" else column.desc())

    items = query.offset((page - 1) * limit).limit(limit).all()
    return items, total


def create_task(db: Session, data: dict) -> Task:
    task = Task(**data)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def update_task(db: Session, task: Task, data: dict) -> Task:
    for key, value in data.items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task: Task):
    db.delete(task)
    db.commit()
