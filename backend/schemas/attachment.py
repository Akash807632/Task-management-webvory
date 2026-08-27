from datetime import datetime

from pydantic import BaseModel


class AttachmentOut(BaseModel):
    id: int
    task_id: int
    user_id: int | None
    filename: str
    size: int
    created_at: datetime

    model_config = {"from_attributes": True}
