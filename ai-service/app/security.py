import hmac

from fastapi import Header, HTTPException

from app.config import settings


def require_key(x_ai_key: str = Header(default="")) -> None:
    # Fail closed: without a configured key, nothing is served.
    if not settings.api_key:
        raise HTTPException(status_code=503, detail="AI_SERVICE_KEY is not configured")
    if not hmac.compare_digest(x_ai_key.encode(), settings.api_key.encode()):
        raise HTTPException(status_code=401, detail="Invalid API key")
