from datetime import datetime

from pydantic import BaseModel


class NotificationOut(BaseModel):
    id: int
    task_id: int | None
    message: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}
