import uuid
from datetime import datetime
from pydantic import BaseModel


class TokenBalanceResponse(BaseModel):
    user_id: uuid.UUID
    balance: int
    updated_at: datetime

    model_config = {"from_attributes": True}


class TokenTransactionResponse(BaseModel):
    id: uuid.UUID
    amount: int
    transaction_type: str
    description: str | None
    reference_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
