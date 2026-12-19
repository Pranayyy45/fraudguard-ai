from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=100)
    password: str = Field(..., min_length=6, max_length=128)


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TransactionInput(BaseModel):
    Time: float = Field(..., ge=0)
    Amount: float = Field(..., ge=0)
    V1: float = 0.0
    V2: float = 0.0
    V3: float = 0.0
    V4: float = 0.0
    V5: float = 0.0
    V6: float = 0.0
    V7: float = 0.0
    V8: float = 0.0
    V9: float = 0.0
    V10: float = 0.0
    V11: float = 0.0
    V12: float = 0.0
    V13: float = 0.0
    V14: float = 0.0
    V15: float = 0.0
    V16: float = 0.0
    V17: float = 0.0
    V18: float = 0.0
    V19: float = 0.0
    V20: float = 0.0
    V21: float = 0.0
    V22: float = 0.0
    V23: float = 0.0
    V24: float = 0.0
    V25: float = 0.0
    V26: float = 0.0
    V27: float = 0.0
    V28: float = 0.0


class TransactionResponse(BaseModel):
    id: int
    time_feature: float
    amount: float
    risk_score: float
    prediction_label: str
    model_version: str
    source: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AlertUpdate(BaseModel):
    review_status: str = Field(..., pattern="^(PENDING|REVIEWED_SAFE|CONFIRMED_SUSPICIOUS)$")
    reviewer_notes: str | None = None


class AlertResponse(BaseModel):
    id: int
    transaction_id: int
    review_status: str
    reviewer_notes: str | None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
