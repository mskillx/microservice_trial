import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.deps import get_current_user
from app.models.user import User, OAuthAccount, RefreshToken
from app.models.token import TokenBalance
from app.schemas.user import GoogleAuthRequest, TokenResponse, RefreshRequest, UserResponse
from app.services import auth as auth_svc
from app.services.google_oauth import exchange_code_for_tokens, get_google_user_info, get_google_auth_url

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory state store — use Redis in production
_oauth_states: dict[str, str] = {}


@router.get("/google/url")
async def google_auth_url():
    state = secrets.token_urlsafe(32)
    _oauth_states[state] = "pending"
    return {"url": get_google_auth_url(state), "state": state}


@router.post("/google/callback", response_model=TokenResponse)
async def google_callback(body: GoogleAuthRequest, db: AsyncSession = Depends(get_db)):
    try:
        google_tokens = await exchange_code_for_tokens(body.code, body.redirect_uri)
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to exchange Google code")

    try:
        user_info = await get_google_user_info(google_tokens["access_token"])
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to fetch Google user info")

    google_id = user_info["sub"]
    email = user_info["email"]

    # Find or create user
    result = await db.execute(
        select(OAuthAccount).where(
            OAuthAccount.provider == "google",
            OAuthAccount.provider_user_id == google_id,
        )
    )
    oauth_account = result.scalar_one_or_none()

    if oauth_account:
        user = oauth_account.user
    else:
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if not user:
            user = User(
                email=email,
                full_name=user_info.get("name"),
                avatar_url=user_info.get("picture"),
                is_verified=True,
            )
            db.add(user)
            await db.flush()

            # Grant signup bonus tokens
            db.add(TokenBalance(user_id=user.id, balance=100))

        oauth_account = OAuthAccount(
            user_id=user.id,
            provider="google",
            provider_user_id=google_id,
            access_token=google_tokens.get("access_token"),
            refresh_token=google_tokens.get("refresh_token"),
        )
        db.add(oauth_account)
        await db.flush()

    access_token = auth_svc.create_access_token(user.id, user.email)
    refresh_token = await auth_svc.create_refresh_token(user.id, db)

    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    db_token = await auth_svc.validate_refresh_token(body.refresh_token, db)
    if not db_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")

    result = await db.execute(select(User).where(User.id == db_token.user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    # Rotate refresh token
    db_token.revoked = True
    access_token = auth_svc.create_access_token(user.id, user.email)
    new_refresh_token = await auth_svc.create_refresh_token(user.id, db)

    return TokenResponse(access_token=access_token, refresh_token=new_refresh_token)


@router.post("/logout")
async def logout(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    await auth_svc.revoke_refresh_token(body.refresh_token, db)
    return {"detail": "Logged out"}


@router.get("/me", response_model=UserResponse)
async def me(current_user: User = Depends(get_current_user)):
    return current_user
