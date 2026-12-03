from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.security import require_key
from services import chatbot

router = APIRouter()


class Msg(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class ChatIn(BaseModel):
    messages: list[Msg] = Field(min_length=1, max_length=10)
    language: Literal["EN", "AM"] = "EN"


@router.post("/chat", dependencies=[Depends(require_key)])
async def chat(body: ChatIn):
    if body.messages[-1].role != "user":
        raise HTTPException(status_code=400, detail="The last message must be from the user")
    try:
        reply = await chatbot.ask([m.model_dump() for m in body.messages], body.language)
    except chatbot.ChatUnavailable:
        raise HTTPException(status_code=503, detail="Chatbot is not configured")
    except chatbot.ChatFailed:
        raise HTTPException(status_code=502, detail="Chat provider error")
    return {
        "reply": reply,
        "disclaimer": "AI answers can be wrong. Confirm important decisions with an agricultural expert.",
    }
