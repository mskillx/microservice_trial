import stripe
from app.config import get_settings

settings = get_settings()
stripe.api_key = settings.stripe_secret_key

TOKEN_PACKAGES = {
    "100": {"tokens": 100, "price_id": settings.stripe_price_100_tokens, "amount_cents": 499},
    "500": {"tokens": 500, "price_id": settings.stripe_price_500_tokens, "amount_cents": 1999},
    "2000": {"tokens": 2000, "price_id": settings.stripe_price_2000_tokens, "amount_cents": 6999},
}


def create_checkout_session(
    user_id: str,
    package: str,
    success_url: str,
    cancel_url: str,
) -> stripe.checkout.Session:
    pkg = TOKEN_PACKAGES.get(package)
    if not pkg:
        raise ValueError(f"Unknown token package: {package}")

    return stripe.checkout.Session.create(
        payment_method_types=["card"],
        line_items=[{"price": pkg["price_id"], "quantity": 1}],
        mode="payment",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"user_id": user_id, "tokens": str(pkg["tokens"]), "package": package},
    )


def construct_webhook_event(payload: bytes, sig_header: str) -> stripe.Event:
    return stripe.Webhook.construct_event(payload, sig_header, settings.stripe_webhook_secret)


def get_package_info(package: str) -> dict:
    return TOKEN_PACKAGES.get(package, {})
