"""Seed the database with demo users, tasks and comments.

Run: python seed.py
"""
import random
from datetime import date, timedelta

from database import Base, engine, SessionLocal
from models import User, Task, Comment, ActivityLog
from utils.security import hash_password

USERS = [
    ("Akash Sharma", "akash@example.com", "admin"),
    ("Priya Verma", "priya@example.com", "member"),
    ("Rohit Mehta", "rohit@example.com", "member"),
    ("Sneha Kapoor", "sneha@example.com", "member"),
    ("Arjun Singh", "arjun@example.com", "member"),
]

TASKS = [
    ("Set up staging environment", "Provision a staging server and configure CI deploys to it.", "in_progress", "high"),
    ("Fix login redirect bug", "After login the user lands on a blank page if they came from a deep link.", "pending", "urgent"),
    ("Update onboarding docs", "The setup guide still references the old repo structure.", "pending", "low"),
    ("Migrate images to CDN", "Move product images off the app server to reduce load times.", "in_progress", "medium"),
    ("Quarterly security review", "Go through dependency audit and rotate API keys.", "blocked", "high"),
    ("Redesign settings page", "Settings page is cluttered, split it into tabs.", "pending", "medium"),
    ("Add export to CSV", "Clients keep asking for a CSV export on the reports screen.", "completed", "medium"),
    ("Database backup automation", "Nightly backups with 30 day retention.", "completed", "high"),
    ("Refactor email templates", "Consolidate the 12 near-identical templates into one base layout.", "pending", "low"),
    ("Shopify webhook integration", "Sync order updates from the Shopify store into our system.", "in_progress", "urgent"),
    ("Improve search relevance", "Search returns stale results, tune the ranking.", "pending", "medium"),
    ("Fix mobile nav overlap", "The dropdown menu overlaps the page header on small screens.", "completed", "low"),
    ("Set up error tracking", "Wire up Sentry (or similar) for backend and frontend.", "in_progress", "high"),
    ("Client demo preparation", "Prepare demo data and walkthrough for Thursday's client call.", "pending", "urgent"),
    ("Archive old projects", "Move 2023 projects to cold storage.", "completed", "low"),
    ("Upgrade Node version", "We're two LTS versions behind, upgrade and test.", "blocked", "medium"),
    ("Payment retry logic", "Failed payments should retry 3 times with backoff.", "pending", "high"),
    ("Write API usage guide", "Internal doc for how other teams should consume our API.", "pending", "medium"),
    ("Clean up feature flags", "Remove flags that have been 100% rolled out for months.", "completed", "low"),
    ("Investigate slow dashboard", "Dashboard takes 6+ seconds for accounts with many records.", "in_progress", "urgent"),
    ("Team offsite planning", "Book venue and collect agenda topics.", "pending", "low"),
    ("Rotate staging credentials", "Staging DB password has been shared too widely.", "completed", "medium"),
    ("Accessibility audit", "Run the app through axe and fix the top issues.", "pending", "medium"),
    ("Invoice PDF generation", "Generate branded PDF invoices instead of plain HTML.", "in_progress", "medium"),
    ("Monitor disk usage alerts", "We ran out of disk twice last month, add alerting.", "blocked", "urgent"),
]

COMMENTS = [
    "I'll pick this up after the current sprint.",
    "Blocked on access, waiting for IT to respond.",
    "Pushed a first version, please review.",
    "This is more work than expected, might need another day.",
    "Done, let me know if anything looks off.",
    "Can we discuss this in tomorrow's standup?",
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(User).count() > 0:
        print("Database already has data, skipping seed.")
        db.close()
        return

    users = []
    for name, email, role in USERS:
        user = User(name=name, email=email, role=role, password_hash=hash_password("password123"))
        db.add(user)
        users.append(user)
    db.commit()

    random.seed(42)
    today = date.today()
    tasks = []
    for i, (title, desc, status, priority) in enumerate(TASKS):
        # spread due dates around today so some tasks show up as overdue
        offset = random.randint(-10, 21)
        task = Task(
            title=title,
            description=desc,
            status=status,
            priority=priority,
            assigned_to=random.choice(users).id,
            created_by=random.choice(users).id,
            due_date=today + timedelta(days=offset) if i % 5 != 4 else None,
        )
        db.add(task)
        tasks.append(task)
    db.commit()

    for task in random.sample(tasks, 12):
        for text in random.sample(COMMENTS, random.randint(1, 2)):
            db.add(Comment(task_id=task.id, user_id=random.choice(users).id, comment=text))
        db.add(ActivityLog(
            task_id=task.id, user_id=task.created_by,
            action="created", details=f"created task '{task.title}'",
        ))
    db.commit()

    print(f"Seeded {len(users)} users and {len(tasks)} tasks.")
    print("Login with akash@example.com / password123 (admin)")
    db.close()


if __name__ == "__main__":
    seed()
