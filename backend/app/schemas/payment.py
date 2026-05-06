import uuid
from datetime import datetime
from pydantic import BaseModel


class CheckoutSessionRequest(BaseModel):
    package: str  # "100" | "500" | "2000"
    success_url: str
    cancel_url: str


class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str


class PaymentResponse(BaseModel):
    id: uuid.UUID
    amount_cents: int
    currency: str
    tokens_purchased: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
