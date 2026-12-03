import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _hosts(raw: str) -> tuple[str, ...]:
    return tuple(h.strip().lower() for h in raw.split(",") if h.strip())


def resolve(p: str) -> Path:
    path = Path(p)
    return path if path.is_absolute() else BASE_DIR / path


@dataclass(frozen=True)
class Settings:
    api_key: str = os.getenv("AI_SERVICE_KEY", "")
    model_path: str = os.getenv("MODEL_PATH", "models/crop_disease.onnx")
    labels_path: str = os.getenv("LABELS_PATH", "models/labels.json")
    treatments_path: str = os.getenv("TREATMENTS_PATH", "models/treatments.json")
    model_url: str = os.getenv("MODEL_URL", "")
    model_sha256: str = os.getenv("MODEL_SHA256", "")
    model_version: str = os.getenv("MODEL_VERSION", "unversioned")
    anthropic_key: str = os.getenv("ANTHROPIC_API_KEY", "")
    chat_model: str = os.getenv("CHAT_MODEL", "claude-haiku-5-5")
    allowed_image_hosts: tuple[str, ...] = _hosts(os.getenv("ALLOWED_IMAGE_HOSTS", "res.cloudinary.com"))
    max_image_bytes: int = 5 * 1024 * 1024
    max_model_bytes: int = 200 * 1024 * 1024


settings = Settings()
