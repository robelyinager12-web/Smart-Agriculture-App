import os

os.environ["AI_SERVICE_KEY"] = "test-key"
os.environ.pop("ANTHROPIC_API_KEY", None)

import pytest
from fastapi.testclient import TestClient

from app.main import app
from services import disease_model

client = TestClient(app)
H = {"X-AI-Key": "test-key"}


def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_requires_key():
    assert client.post("/recommend-crops", json={"soil_ph": 6, "temperature_c": 20}).status_code == 401
    assert client.post("/recommend-crops", headers={"X-AI-Key": "wrong"}, json={"soil_ph": 6, "temperature_c": 20}).status_code == 401


def test_recommend_highlands():
    r = client.post("/recommend-crops", headers=H, json={"temperature_c": 14, "annual_rainfall_mm": 800, "soil_ph": 6.0, "elevation_m": 3100})
    assert r.status_code == 200
    recs = r.json()["recommendations"]
    assert recs[0]["fit_percent"] >= recs[-1]["fit_percent"]
    assert recs[0]["crop"] in {"Barley", "Potato", "Faba bean", "Wheat"}


def test_recommend_needs_two_inputs():
    assert client.post("/recommend-crops", headers=H, json={"soil_ph": 6}).status_code == 422


def test_predict_without_model_is_503_not_fake():
    r = client.post("/predict", headers=H, json={"image_url": "https://res.cloudinary.com/x/a.jpg"})
    assert r.status_code == 503


@pytest.mark.parametrize("url", [
    "http://res.cloudinary.com/a.jpg",
    "https://169.254.169.254/latest/meta-data",
    "https://evil.example.com/a.jpg",
    "https://user:pw@res.cloudinary.com/a.jpg",
])
def test_blocks_bad_image_urls(url):
    with pytest.raises(disease_model.ImageError):
        disease_model.check_url(url)


def test_chat_not_configured():
    r = client.post("/chat", headers=H, json={"messages": [{"role": "user", "content": "hello"}]})
    assert r.status_code == 503
