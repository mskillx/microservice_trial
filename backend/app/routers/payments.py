import stripe
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.models.payment import Payment
from app.models.token import TokenBalance, TokenTransaction
from app.schemas.payment import CheckoutSessionRequest, CheckoutSessionResponse, PaymentResponse
from app.services.stripe_service import create_checkout_session, construct_webhook_event, get_package_info

router = APIRouter(prefix="/payments", tags=["payments"])


@router.post("/checkout", response_model=CheckoutSessionResponse)
async def create_checkout(
    body: CheckoutSessionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    pkg = get_package_info(body.package)
    if not pkg:
        raise HTTPException(status_code=400, detail="Invalid package")

    try:
        session = create_checkout_session(
            user_id=str(current_user.id),
            package=body.package,
            success_url=body.success_url,
            cancel_url=body.cancel_url,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Stripe error: {str(e)}")

    # Pre-create payment record as pending
    payment = Payment(
        user_id=current_user.id,
        stripe_payment_intent_id=session.payment_intent or f"pending_{session.id}",
        stripe_session_id=session.id,
        amount_cents=pkg["amount_cents"],
        tokens_purchased=pkg["tokens"],
        status="pending",
    )
    db.add(payment)
    await db.flush()

    return CheckoutSessionResponse(checkout_url=session.url, session_id=session.id)


@router.post("/webhook", status_code=200)
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")

    try:
        event = construct_webhook_event(payload, sig_header)
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    if event["type"] == "checkout.session.completed":
        session_data = event["data"]["object"]
        session_id = session_data["id"]
        payment_intent_id = session_data.get("payment_intent")
        metadata = session_data.get("metadata", {})
        tokens = int(metadata.get("tokens", 0))
        user_id = metadata.get("user_id")

        result = await db.execute(select(Payment).where(Payment.stripe_session_id == session_id))
        payment = result.scalar_one_or_none()
        if payment and payment.status == "pending":
            payment.status = "completed"
            if payment_intent_id:
                payment.stripe_payment_intent_id = payment_intent_id

            result = await db.execute(select(TokenBalance).where(TokenBalance.user_id == payment.user_id))
            balance = result.scalar_one_or_none()
            if balance:
                balance.balance += tokens
            else:
                db.add(TokenBalance(user_id=payment.user_id, balance=tokens))

            db.add(TokenTransaction(
                user_id=payment.user_id,
                amount=tokens,
                transaction_type="purchase",
                description=f"Purchased {tokens} tokens",
                reference_id=str(payment.id),
            ))

    return {"received": True}


@router.get("/history", response_model=list[PaymentResponse])
async def payment_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Payment)
        .where(Payment.user_id == current_user.id)
        .order_by(Payment.created_at.desc())
    )
    return result.scalars().all()
