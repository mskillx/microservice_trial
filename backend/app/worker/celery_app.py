from celery import Celery
from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "saas_worker",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=["app.worker.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    result_expires=3600,
    beat_schedule={
        "cleanup-expired-tokens-daily": {
            "task": "app.worker.tasks.cleanup_expired_refresh_tokens",
            "schedule": 86400.0,  # every 24h
        },
    },
)
