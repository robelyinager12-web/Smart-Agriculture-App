from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, model_validator

from app.security import require_key
from services.recommender import recommend

router = APIRouter()


class RecommendIn(BaseModel):
    temperature_c: Optional[float] = Field(default=None, ge=-10, le=50)
    annual_rainfall_mm: Optional[float] = Field(default=None, ge=0, le=6000)
    soil_ph: Optional[float] = Field(default=None, ge=3, le=10)
    elevation_m: Optional[float] = Field(default=None, ge=-200, le=5000)

    @model_validator(mode="after")
    def need_two(self):
        given = [v for v in (self.temperature_c, self.annual_rainfall_mm, self.soil_ph, self.elevation_m) if v is not None]
        if len(given) < 2:
            raise ValueError("Provide at least two of: temperature_c, annual_rainfall_mm, soil_ph, elevation_m")
        return self


@router.post("/recommend-crops", dependencies=[Depends(require_key)])
def recommend_crops(body: RecommendIn):
    return recommend(body.temperature_c, body.annual_rainfall_mm, body.soil_ph, body.elevation_m)
