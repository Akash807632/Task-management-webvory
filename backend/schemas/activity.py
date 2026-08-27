from datetime import datetime

from pydantic import BaseModel

from schemas.user import UserOut


class ActivityOut(BaseModel):
    id: int
    user_id: int | None
    task_id: int | None
    action: str
    details: str
    created_at: datetime
    user: UserOut | None = None

    model_config = {"from_attributes": True}


class ActivityListOut(BaseModel):
    items: list[ActivityOut]
    total: int
    page: int
    limit: int
    pages: int
