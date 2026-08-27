from fastapi import HTTPException
from sqlalchemy.orm import Session

from models import Task, User
from repositories import task_repo, user_repo, notification_repo
from services import activity_service


def _check_assignee(db: Session, assigned_to: int | None):
    if assigned_to is not None and not user_repo.get_by_id(db, assigned_to):
        raise HTTPException(status_code=400, detail="Assigned user does not exist")


def get_or_404(db: Session, task_id: int) -> Task:
    task = task_repo.get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


def create(db: Session, data: dict, user: User) -> Task:
    _check_assignee(db, data.get("assigned_to"))
    data["created_by"] = user.id
    task = task_repo.create_task(db, data)
    activity_service.log(db, user.id, "created", f"created task '{task.title}'", task.id)
    if task.assigned_to and task.assigned_to != user.id:
        notification_repo.create(
            db, task.assigned_to, f"{user.name} assigned you the task '{task.title}'", task.id
        )
    return task


def update(db: Session, task_id: int, data: dict, user: User) -> Task:
    task = get_or_404(db, task_id)
    _check_assignee(db, data.get("assigned_to"))

    # note down what changed for the activity log
    changes = []
    for field in ("status", "priority", "assigned_to", "due_date", "title"):
        if field in data and data[field] != getattr(task, field):
            changes.append(f"{field}: {getattr(task, field)} -> {data[field]}")

    old_assignee = task.assigned_to
    task = task_repo.update_task(db, task, data)

    if changes:
        activity_service.log(db, user.id, "updated", "; ".join(str(c) for c in changes), task.id)
    if task.assigned_to and task.assigned_to != old_assignee and task.assigned_to != user.id:
        notification_repo.create(
            db, task.assigned_to, f"{user.name} assigned you the task '{task.title}'", task.id
        )
    elif "status" in data and task.assigned_to and task.assigned_to != user.id:
        notification_repo.create(
            db, task.assigned_to, f"{user.name} moved '{task.title}' to {task.status}", task.id
        )
    return task


def delete(db: Session, task_id: int, user: User):
    task = get_or_404(db, task_id)
    if user.role != "admin" and task.created_by != user.id:
        raise HTTPException(status_code=403, detail="Only admins or the task creator can delete a task")
    title = task.title
    task_repo.delete_task(db, task)
    activity_service.log(db, user.id, "deleted", f"deleted task '{title}'")
