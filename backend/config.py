import os
from dotenv import load_dotenv

load_dotenv()

# falls back to sqlite so the project runs without postgres installed
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./taskapp.db")

# Render (and most hosts) give a plain "postgresql://" url, but we're on the
# psycopg3 driver which needs "postgresql+psycopg://" - patch it up here so
# nobody has to hand-edit the connection string in the dashboard.
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-key-change-this-in-production")
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = int(os.getenv("TOKEN_EXPIRE_MINUTES", "1440"))

UPLOAD_DIR = os.getenv("UPLOAD_DIR", os.path.join(os.path.dirname(__file__), "uploads"))
MAX_UPLOAD_SIZE = 5 * 1024 * 1024  # 5 MB

EXTERNAL_USERS_API = os.getenv("EXTERNAL_USERS_API", "https://randomuser.me/api/?results=6")
