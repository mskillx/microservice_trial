import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.models.widget import Widget, DashboardLayout
from app.models.token import TokenBalance, TokenTransaction
from app.schemas.widget import (
    WidgetCreate, WidgetUpdate, WidgetResponse,
    DashboardLayoutUpdate, DashboardLayoutResponse,
    WidgetActionRequest, WidgetActionResponse,
)
from app.worker.tasks import run_widget_action

router = APIRouter(prefix="/widgets", tags=["widgets"])


@router.get("/", response_model=list[WidgetResponse])
async def list_widgets(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Widget).where(Widget.user_id == current_user.id, Widget.is_active == True))
    return result.scalars().all()


@router.post("/", response_model=WidgetResponse, status_code=status.HTTP_201_CREATED)
async def create_widget(
    body: WidgetCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    widget = Widget(user_id=current_user.id, **body.model_dump())
    db.add(widget)
    await db.flush()
    await db.refresh(widget)
    return widget


@router.patch("/{widget_id}", response_model=WidgetResponse)
async def update_widget(
    widget_id: uuid.UUID,
    body: WidgetUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Widget).where(Widget.id == widget_id, Widget.user_id == current_user.id))
    widget = result.scalar_one_or_none()
    if not widget:
        raise HTTPException(status_code=404, detail="Widget not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(widget, field, value)
    await db.flush()
    await db.refresh(widget)
    return widget


@router.delete("/{widget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_widget(
    widget_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Widget).where(Widget.id == widget_id, Widget.user_id == current_user.id))
    widget = result.scalar_one_or_none()
    if not widget:
        raise HTTPException(status_code=404, detail="Widget not found")
    widget.is_active = False
    await db.flush()


@router.get("/layout", response_model=DashboardLayoutResponse)
async def get_layout(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(DashboardLayout).where(DashboardLayout.user_id == current_user.id))
    layout = result.scalar_one_or_none()
    if not layout:
        layout = DashboardLayout(user_id=current_user.id, layout=[])
        db.add(layout)
        await db.flush()
        await db.refresh(layout)
    return layout


@router.put("/layout", response_model=DashboardLayoutResponse)
async def save_layout(
    body: DashboardLayoutUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(DashboardLayout).where(DashboardLayout.user_id == current_user.id))
    layout_row = result.scalar_one_or_none()

    layout_data = [item.model_dump() for item in body.layout]
    if layout_row:
        layout_row.layout = layout_data
    else:
        layout_row = DashboardLayout(user_id=current_user.id, layout=layout_data)
        db.add(layout_row)
    await db.flush()
    await db.refresh(layout_row)
    return layout_row


@router.get("/jobs/{job_id}")
async def get_job_result(
    job_id: str,
    current_user: User = Depends(get_current_user),
):
    from app.worker.celery_app import celery_app
    task = celery_app.AsyncResult(job_id)
    if task.state in ("PENDING", "STARTED", "RETRY"):
        return {"status": "pending"}
    elif task.state == "SUCCESS":
        return {"status": "complete", "result": task.result}
    return {"status": "error", "message": str(task.result)}


@router.post("/action", response_model=WidgetActionResponse)
async def trigger_widget_action(
    body: WidgetActionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Widget).where(Widget.id == body.widget_id, Widget.user_id == current_user.id, Widget.is_active == True)
    )
    widget = result.scalar_one_or_none()
    if not widget:
        raise HTTPException(status_code=404, detail="Widget not found")

    result = await db.execute(select(TokenBalance).where(TokenBalance.user_id == current_user.id))
    balance = result.scalar_one_or_none()
    if not balance or balance.balance < widget.token_cost:
        raise HTTPException(status_code=402, detail="Insufficient token balance")

    balance.balance -= widget.token_cost
    db.add(TokenTransaction(
        user_id=current_user.id,
        amount=-widget.token_cost,
        transaction_type="usage",
        description=f"Widget action: {body.action}",
        reference_id=str(widget.id),
    ))
    await db.flush()

    task = run_widget_action.delay(
        str(current_user.id),
        str(widget.id),
        widget.widget_type,
        body.action,
        body.payload,
    )

    return WidgetActionResponse(
        job_id=task.id,
        status="queued",
        tokens_consumed=widget.token_cost,
        remaining_balance=balance.balance,
    )
