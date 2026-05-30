import os
from pathlib import Path

from dotenv import load_dotenv


PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = Path(__file__).resolve().parents[1]

for env_file in (
    PROJECT_ROOT / ".env.local",
    PROJECT_ROOT / ".env",
    BACKEND_ROOT / ".env.local",
    BACKEND_ROOT / ".env",
):
    load_dotenv(env_file, override=False)


MAX_UPLOAD_BYTES = int(os.getenv("CLEANSET_MAX_UPLOAD_MB", "25")) * 1024 * 1024
PREVIEW_ROWS = 25
STORAGE_BACKEND = os.getenv("CLEANSET_STORAGE_BACKEND", "memory").strip().lower()
LOCAL_STORAGE_DIR = os.getenv("CLEANSET_LOCAL_STORAGE_DIR", "/tmp/cleanset-ai/sessions")
GCS_BUCKET = os.getenv("CLEANSET_GCS_BUCKET", "").strip()
GCS_PREFIX = os.getenv("CLEANSET_GCS_PREFIX", "cleanset-ai").strip().strip("/")
FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "").strip()
FIREBASE_STORAGE_BUCKET = os.getenv("FIREBASE_STORAGE_BUCKET", "").strip()
FIREBASE_CREDENTIALS_JSON = os.getenv("FIREBASE_CREDENTIALS_JSON", "").strip()
_FIREBASE_CREDENTIALS_FILE = os.getenv("FIREBASE_CREDENTIALS_FILE", "").strip()
FIREBASE_CREDENTIALS_FILE = (
    str((PROJECT_ROOT / _FIREBASE_CREDENTIALS_FILE).resolve())
    if _FIREBASE_CREDENTIALS_FILE and not Path(_FIREBASE_CREDENTIALS_FILE).is_absolute()
    else _FIREBASE_CREDENTIALS_FILE
)
FIRESTORE_COLLECTION = os.getenv("FIRESTORE_COLLECTION", "cleanset_sessions").strip()
AI_PROVIDER = os.getenv("CLEANSET_AI_PROVIDER", "rule_based").strip().lower()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
GEMINI_TIMEOUT_SECONDS = float(os.getenv("GEMINI_TIMEOUT_SECONDS", "20"))

DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

_CONFIGURED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CLEANSET_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]
# Track whether origins came from the environment so the app can warn at startup
# when only the localhost defaults are active (a common production misconfiguration
# that silently blocks the deployed frontend via CORS).
ALLOWED_ORIGINS_FROM_ENV = bool(_CONFIGURED_ORIGINS)
ALLOWED_ORIGINS = _CONFIGURED_ORIGINS or DEFAULT_ALLOWED_ORIGINS
# Optional regex (e.g. "https://.*\\.run\\.app") for matching origins whose exact
# URL is not known ahead of time. Empty = disabled.
ALLOWED_ORIGIN_REGEX = os.getenv("CLEANSET_ALLOWED_ORIGIN_REGEX", "").strip() or None
