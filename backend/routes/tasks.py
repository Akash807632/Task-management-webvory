import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import User, ActivityLog
from repositories import task_repo, comment_repo, notification_repo
from schemas.activity import ActivityOut
from schemas.comment import CommentCreate, CommentOut
from schemas.common import TaskStatus, TaskPriority
from schemas.task import TaskCreate, TaskUpdate, TaskStatusUpdate, TaskOut, TaskListOut
from services import task_service
from utils.deps import get_current_user

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=TaskListOut)
def list_tasks(
    search: str | None = None,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    assignee: int | None = None,
    sort_by: str = "created_at",
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    items, total = task_repo.list_tasks(
        db,
        search=search,
        status=status.value if status else None,
        priority=priority.value if priority else None,
        assignee=assignee,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        limit=limit,
    )
    return TaskListOut(
        items=items, total=total, page=page, limit=limit,
        pages=max(1, math.ceil(total / limit)),
    )


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return task_service.get_or_404(db, task_id)


@router.post("", response_model=TaskOut, status_code=201)
def create_task(body: TaskCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return task_service.create(db, body.model_dump(), user)


@router.put("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int, body: TaskUpdate,
    db: Session = Depends(get_db), user: User = Depends(get_current_user),
):
    return task_service.update(db, task_id, body.model_dump(exclude_unset=True), user)


@router.patch("/{task_id}/status", response_model=TaskOut)
def update_status(
    task_id: int, body: TaskStatusUpdate,
    db: Session = Depends(get_db), user: User = Depends(get_current_user),
):
    # used by the kanban board drag and drop
    return task_service.update(db, task_id, {"status": body.status.value}, user)


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    task_service.delete(db, task_id, user)


@router.get("/{task_id}/comments", response_model=list[CommentOut])
def list_comments(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    task_service.get_or_404(db, task_id)
    return comment_repo.list_for_task(db, task_id)


@router.post("/{task_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(
    task_id: int, body: CommentCreate,
    db: Session = Depends(get_db), user: User = Depends(get_current_user),
):
    task = task_service.get_or_404(db, task_id)
    comment = comment_repo.create_comment(db, task_id, user.id, body.comment)
    if task.assigned_to and task.assigned_to != user.id:
        notification_repo.create(
            db, task.assigned_to, f"{user.name} commented on '{task.title}'", task.id
        )
    return comment


@router.get("/{task_id}/activity", response_model=list[ActivityOut])
def task_activity(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    task_service.get_or_404(db, task_id)
    return (
        db.query(ActivityLog)
        .options(joinedload(ActivityLog.user))
        .filter(ActivityLog.task_id == task_id)
        .order_by(ActivityLog.created_at.desc())
        .all()
    )
