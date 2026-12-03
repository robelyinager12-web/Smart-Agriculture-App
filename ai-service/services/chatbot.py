import httpx

from app.config import settings

SYSTEM_PROMPT = (
    "You are the assistant inside a smart agriculture app for smallholder farmers in Ethiopia. "
    "Reply in the language of the user's last message (Amharic or English). Be practical, short and clear. "
    "Never state exact pesticide or herbicide doses and never recommend mixing chemicals; instead explain the "
    "general approach and tell the farmer to confirm with the local agriculture office or an expert in the app's "
    "Consultation tab. Never invent market prices, weather or statistics. If you are unsure, say so. "
    "For poisoning or other health emergencies, tell the person to seek medical help immediately."
)


class ChatUnavailable(RuntimeError):
    pass


class ChatFailed(RuntimeError):
    pass


async def ask(messages: list[dict], language: str) -> str:
    if not settings.anthropic_key:
        raise ChatUnavailable("Chatbot is not configured")
    hint = "The user prefers Amharic." if language == "AM" else "The user prefers English."
    try:
        async with httpx.AsyncClient(timeout=45) as client:
            r = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.anthropic_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": settings.chat_model,
                    "max_tokens": 700,
                    "system": f"{SYSTEM_PROMPT} {hint}",
                    "messages": messages,
                },
            )
    except httpx.HTTPError:
        raise ChatFailed("Chat provider unreachable")
    if r.status_code != 200:
        raise ChatFailed("Chat provider error")
    parts = r.json().get("content", [])
    text = "".join(p.get("text", "") for p in parts if p.get("type") == "text").strip()
    if not text:
        raise ChatFailed("Empty reply")
    return text
