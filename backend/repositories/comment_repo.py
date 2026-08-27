from sqlalchemy.orm import Session, joinedload

from models import Comment


def list_for_task(db: Session, task_id: int) -> list[Comment]:
    return (
        db.query(Comment)
        .options(joinedload(Comment.user))
        .filter(Comment.task_id == task_id)
        .order_by(Comment.created_at.asc())
        .all()
    )


def create_comment(db: Session, task_id: int, user_id: int, text: str) -> Comment:
    comment = Comment(task_id=task_id, user_id=user_id, comment=text)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment
