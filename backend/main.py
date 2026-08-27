import asyncio
import os
from contextlib import asynccontextmanager
from datetime import date, datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine, SessionLocal
from models import Task, Notification
from routes import auth, tasks, users, dashboard, notifications, attachments, external, audit


def check_overdue_tasks():
    """Notify assignees about overdue tasks. Runs in the background every hour."""
    db = SessionLocal()
    try:
        overdue = (
            db.query(Task)
            .filter(Task.due_date < date.today(), Task.status != "completed", Task.assigned_to.isnot(None))
            .all()
        )
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        for task in overdue:
            # don't notify twice for the same task on the same day
            already = (
                db.query(Notification)
                .filter(
                    Notification.task_id == task.id,
                    Notification.user_id == task.assigned_to,
                    Notification.message.like("%overdue%"),
                    Notification.created_at >= today_start.replace(tzinfo=None),
                )
                .first()
            )
            if not already:
                db.add(Notification(
                    user_id=task.assigned_to, task_id=task.id,
                    message=f"Task '{task.title}' is overdue",
                ))
        db.commit()
    finally:
        db.close()


async def overdue_loop():
    while True:
        try:
            check_overdue_tasks()
        except Exception as e:
            print(f"overdue check failed: {e}")
        await asyncio.sleep(3600)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    job = asyncio.create_task(overdue_loop())
    yield
    job.cancel()


app = FastAPI(
    title="Task Manager API",
    description="Internal task and management dashboard API",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = ["http://localhost:5173", "http://localhost:4173", "http://localhost:3000"]
extra_origin = os.getenv("FRONTEND_URL")
if extra_origin:
    allowed_origins.append(extra_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tasks.router)
app.include_router(users.router)
app.include_router(dashboard.router)
app.include_router(notifications.router)
app.include_router(attachments.router)
app.include_router(external.router)
app.include_router(audit.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
