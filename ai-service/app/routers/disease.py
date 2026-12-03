from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.security import require_key
from services import disease_model

router = APIRouter()


class PredictIn(BaseModel):
    image_url: str = Field(min_length=10, max_length=1000)


@router.post("/predict", dependencies=[Depends(require_key)])
async def predict(body: PredictIn):
    if not await run_in_threadpool(disease_model.ensure_ready):
        raise HTTPException(status_code=503, detail="Disease model is not installed on this server")
    try:
        data = await disease_model.fetch_image(body.image_url)
        return await run_in_threadpool(disease_model.predict, data)
    except disease_model.ImageError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="Prediction failed")
