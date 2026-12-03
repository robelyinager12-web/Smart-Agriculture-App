import hashlib
import io
import json
import logging
import threading
from urllib.parse import urlparse

import httpx
import numpy as np
from PIL import Image, UnidentifiedImageError

from app.config import resolve, settings

log = logging.getLogger("disease_model")
Image.MAX_IMAGE_PIXELS = 50_000_000  # guards against decompression bombs

MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

GENERIC_EN = (
    "Remove and isolate badly affected plants, avoid working in the field when leaves are wet, "
    "and ask an agricultural expert before using any pesticide or fungicide."
)
GENERIC_AM = (
    "በጣም የተጎዱ ተክሎችን ነቅለው ይለዩ፣ ቅጠሉ እርጥብ በሆነ ጊዜ በእርሻ ውስጥ አይስሩ፣ "
    "እና ማንኛውንም ፀረ-ተባይ ወይም ፈንገስ ማጥፊያ ከመጠቀምዎ በፊት የግብርና ባለሙያ ያማክሩ።"
)


class ImageError(ValueError):
    pass


_lock = threading.Lock()
_session = None
_labels: list[str] = []
_treatments: dict = {}


def _files_present() -> bool:
    return resolve(settings.model_path).exists() and resolve(settings.labels_path).exists()


def model_ready() -> bool:
    return _files_present()


def _download_model() -> None:
    url = settings.model_url
    if not url.startswith("https://"):
        raise RuntimeError("MODEL_URL must start with https://")
    dest = resolve(settings.model_path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".tmp")
    digest = hashlib.sha256()
    size = 0
    with httpx.stream("GET", url, follow_redirects=True, timeout=120) as r:
        r.raise_for_status()
        with open(tmp, "wb") as f:
            for chunk in r.iter_bytes():
                size += len(chunk)
                if size > settings.max_model_bytes:
                    raise RuntimeError("Model file is too large")
                digest.update(chunk)
                f.write(chunk)
    if settings.model_sha256 and digest.hexdigest() != settings.model_sha256.lower():
        tmp.unlink(missing_ok=True)
        raise RuntimeError("Model checksum mismatch")
    tmp.replace(dest)


def ensure_ready() -> bool:
    if _files_present():
        return True
    if not settings.model_url:
        return False
    with _lock:
        if _files_present():
            return True
        try:
            _download_model()
        except Exception:
            log.exception("Model download failed")
            return False
    return _files_present()


def _load() -> None:
    global _session, _labels, _treatments
    if _session is not None:
        return
    with _lock:
        if _session is not None:
            return
        import onnxruntime as ort

        sess = ort.InferenceSession(str(resolve(settings.model_path)), providers=["CPUExecutionProvider"])
        labels = json.loads(resolve(settings.labels_path).read_text(encoding="utf-8"))
        if not isinstance(labels, list) or not labels:
            raise RuntimeError("labels.json must be a non-empty list of class names")
        tpath = resolve(settings.treatments_path)
        _treatments = json.loads(tpath.read_text(encoding="utf-8")) if tpath.exists() else {}
        _labels = labels
        _session = sess


def check_url(url: str) -> None:
    p = urlparse(url)
    host = (p.hostname or "").lower()
    if p.scheme != "https" or p.username or p.password or p.port not in (None, 443):
        raise ImageError("Image URL must be a plain https URL")
    if host not in settings.allowed_image_hosts:
        raise ImageError("Image host is not allowed")


async def fetch_image(url: str) -> bytes:
    check_url(url)
    async with httpx.AsyncClient(timeout=20, follow_redirects=False) as client:
        async with client.stream("GET", url) as r:
            if r.status_code != 200:
                raise ImageError("Could not download the image")
            if not r.headers.get("content-type", "").startswith("image/"):
                raise ImageError("URL is not an image")
            buf = bytearray()
            async for chunk in r.aiter_bytes():
                buf.extend(chunk)
                if len(buf) > settings.max_image_bytes:
                    raise ImageError("Image is too large")
    return bytes(buf)


def _preprocess(data: bytes, height: int, width: int, nchw: bool) -> np.ndarray:
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB").resize((width, height))
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise ImageError("File is not a valid image")
    arr = (np.asarray(img, dtype=np.float32) / 255.0 - MEAN) / STD
    if nchw:
        arr = arr.transpose(2, 0, 1)
    return arr[None].astype(np.float32)


def _probabilities(out: np.ndarray) -> np.ndarray:
    out = out.astype(np.float64)
    if out.min() >= 0 and abs(out.sum() - 1) < 1e-3:
        return out  # model already outputs probabilities
    e = np.exp(out - out.max())
    return e / e.sum()


def predict(data: bytes) -> dict:
    _load()
    inp = _session.get_inputs()[0]
    shape = inp.shape
    nchw = shape[1] == 3
    h, w = (shape[2], shape[3]) if nchw else (shape[1], shape[2])
    h = h if isinstance(h, int) else 224
    w = w if isinstance(w, int) else 224

    arr = _preprocess(data, h, w, nchw)
    probs = _probabilities(_session.run(None, {inp.name: arr})[0][0])
    if len(probs) != len(_labels):
        raise RuntimeError("labels.json does not match the model's number of classes")

    order = np.argsort(probs)[::-1][:3]
    preds = [{"label": _labels[i], "confidence": round(float(probs[i]), 4)} for i in order]

    entry = _treatments.get(preds[0]["label"])
    if isinstance(entry, str):
        en, am = entry, None
    elif isinstance(entry, dict):
        en, am = entry.get("en"), entry.get("am")
    else:
        en, am = GENERIC_EN, GENERIC_AM

    return {"predictions": preds, "treatment": en, "treatment_am": am, "model_version": settings.model_version}
