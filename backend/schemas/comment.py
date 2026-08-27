from datetime import datetime

from pydantic import BaseModel, Field

from schemas.user import UserOut


class CommentCreate(BaseModel):
    comment: str = Field(min_length=1, max_length=2000)


class CommentOut(BaseModel):
    id: int
    task_id: int
    user_id: int | None
    comment: str
    created_at: datetime
    user: UserOut | None = None

    model_config = {"from_attributes": True}
