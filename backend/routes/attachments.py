import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

import config
from database import get_db
from models import User, Attachment
from schemas.attachment import AttachmentOut
from services import task_service, activity_service
from utils.deps import get_current_user

router = APIRouter(prefix="/api", tags=["attachments"])


@router.get("/tasks/{task_id}/attachments", response_model=list[AttachmentOut])
def list_attachments(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    task = task_service.get_or_404(db, task_id)
    return task.attachments


@router.post("/tasks/{task_id}/attachments", response_model=AttachmentOut, status_code=201)
async def upload_attachment(
    task_id: int, file: UploadFile,
    db: Session = Depends(get_db), user: User = Depends(get_current_user),
):
    task = task_service.get_or_404(db, task_id)

    contents = await file.read()
    if len(contents) > config.MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 5 MB)")
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    os.makedirs(config.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename)[1][:20]
    stored_name = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join(config.UPLOAD_DIR, stored_name), "wb") as f:
        f.write(contents)

    attachment = Attachment(
        task_id=task.id, user_id=user.id,
        filename=file.filename, stored_name=stored_name, size=len(contents),
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    activity_service.log(db, user.id, "attached", f"uploaded '{file.filename}'", task.id)
    return attachment


@router.get("/attachments/{attachment_id}/download")
def download_attachment(attachment_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    attachment = db.get(Attachment, attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    path = os.path.join(config.UPLOAD_DIR, attachment.stored_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File missing on server")
    return FileResponse(path, filename=attachment.filename)


@router.delete("/attachments/{attachment_id}", status_code=204)
def delete_attachment(attachment_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    attachment = db.get(Attachment, attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    if user.role != "admin" and attachment.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own attachments")
    path = os.path.join(config.UPLOAD_DIR, attachment.stored_name)
    if os.path.exists(path):
        os.remove(path)
    activity_service.log(db, user.id, "removed attachment", f"deleted '{attachment.filename}'", attachment.task_id)
    db.delete(attachment)
    db.commit()
