from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.models.token import TokenBalance, TokenTransaction
from app.schemas.token import TokenBalanceResponse, TokenTransactionResponse

router = APIRouter(prefix="/tokens", tags=["tokens"])


@router.get("/balance", response_model=TokenBalanceResponse)
async def get_balance(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(TokenBalance).where(TokenBalance.user_id == current_user.id))
    balance = result.scalar_one_or_none()
    if not balance:
        balance = TokenBalance(user_id=current_user.id, balance=0)
        db.add(balance)
        await db.flush()
    return balance


@router.get("/transactions", response_model=list[TokenTransactionResponse])
async def get_transactions(
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(TokenTransaction)
        .where(TokenTransaction.user_id == current_user.id)
        .order_by(TokenTransaction.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return result.scalars().all()
