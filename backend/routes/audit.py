import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import User, ActivityLog
from schemas.activity import ActivityListOut
from utils.deps import admin_required

router = APIRouter(prefix="/api/audit-logs", tags=["audit"])


@router.get("", response_model=ActivityListOut)
def audit_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = Depends(admin_required),
):
    query = db.query(ActivityLog).options(joinedload(ActivityLog.user))
    total = query.count()
    items = (
        query.order_by(ActivityLog.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )
    return ActivityListOut(
        items=items, total=total, page=page, limit=limit,
        pages=max(1, math.ceil(total / limit)),
    )
