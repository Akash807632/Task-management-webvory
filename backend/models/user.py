from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="member")  # admin or member
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    assigned_tasks = relationship("Task", back_populates="assignee", foreign_keys="Task.assigned_to")
