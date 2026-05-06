import uuid
from datetime import datetime
from pydantic import BaseModel
from typing import Any


class WidgetCreate(BaseModel):
    widget_type: str
    title: str
    config: dict[str, Any] = {}
    token_cost: int = 1


class WidgetUpdate(BaseModel):
    title: str | None = None
    config: dict[str, Any] | None = None
    is_active: bool | None = None


class WidgetResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    widget_type: str
    title: str
    config: dict[str, Any]
    token_cost: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LayoutItem(BaseModel):
    i: str        # widget id
    x: int
    y: int
    w: int
    h: int
    min_w: int | None = None
    min_h: int | None = None


class DashboardLayoutUpdate(BaseModel):
    layout: list[LayoutItem]


class DashboardLayoutResponse(BaseModel):
    user_id: uuid.UUID
    layout: list[dict]
    updated_at: datetime

    model_config = {"from_attributes": True}


class WidgetActionRequest(BaseModel):
    widget_id: uuid.UUID
    action: str
    payload: dict[str, Any] = {}


class WidgetActionResponse(BaseModel):
    job_id: str
    status: str
    tokens_consumed: int
    remaining_balance: int
