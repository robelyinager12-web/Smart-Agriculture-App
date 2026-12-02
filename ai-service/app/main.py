from fastapi import FastAPI

app = FastAPI(title="Smart Agriculture AI Service")

@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-service"}
