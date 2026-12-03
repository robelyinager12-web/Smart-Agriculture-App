from fastapi import FastAPI

from app.config import settings
from app.routers import chatbot, disease, recommend
from services import disease_model

app = FastAPI(title="Smart Agriculture AI Service", version="1.0.0")

app.include_router(disease.router)
app.include_router(recommend.router)
app.include_router(chatbot.router)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "ai-service",
        "disease_model_ready": disease_model.model_ready(),
        "chatbot_configured": bool(settings.anthropic_key),
    }
