import time
import random
from datetime import datetime, timezone

from app.worker.celery_app import celery_app


@celery_app.task(bind=True, max_retries=3, default_retry_delay=5)
def run_widget_action(self, user_id: str, widget_id: str, widget_type: str, action: str, payload: dict):
    """Dispatch widget-specific background work and return a result."""
    try:
        handler = _WIDGET_HANDLERS.get(widget_type)
        if not handler:
            return {"status": "error", "message": f"Unknown widget type: {widget_type}"}
        return handler(action, payload)
    except Exception as exc:
        raise self.retry(exc=exc)


def _handle_analytics(action: str, payload: dict) -> dict:
    time.sleep(random.uniform(0.5, 1.5))  # simulate processing
    return {
        "status": "complete",
        "data": {
            "visits": random.randint(1000, 9999),
            "conversions": random.uniform(1.5, 8.5),
            "revenue": round(random.uniform(500, 5000), 2),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        },
    }


def _handle_text_generator(action: str, payload: dict) -> dict:
    time.sleep(random.uniform(1.0, 2.5))
    prompt = payload.get("prompt", "Write a short paragraph.")
    mock_texts = [
        f"Based on your prompt '{prompt}', here is a generated response that demonstrates the capabilities of the AI text generation system.",
        "The quick brown fox jumps over the lazy dog — this is a sample generated text to demonstrate functionality.",
        "Our AI-powered text generation system has processed your request and produced this high-quality result.",
    ]
    return {"status": "complete", "text": random.choice(mock_texts)}


def _handle_chart(action: str, payload: dict) -> dict:
    time.sleep(random.uniform(0.3, 1.0))
    labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
    return {
        "status": "complete",
        "chart_data": {
            "labels": labels,
            "datasets": [
                {
                    "label": "Revenue",
                    "data": [random.randint(1000, 10000) for _ in labels],
                }
            ],
        },
    }


_WIDGET_HANDLERS = {
    "analytics": _handle_analytics,
    "text_generator": _handle_text_generator,
    "chart": _handle_chart,
}


@celery_app.task
def cleanup_expired_refresh_tokens():
    """Runs daily via beat to purge expired tokens — uses sync DB connection."""
    from sqlalchemy import create_engine, text
    from app.config import get_settings

    settings = get_settings()
    engine = create_engine(settings.database_url_sync)
    with engine.connect() as conn:
        result = conn.execute(
            text("DELETE FROM refresh_tokens WHERE expires_at < now() OR revoked = true")
        )
        conn.commit()
    return {"deleted": result.rowcount}
