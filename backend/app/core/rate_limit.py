import time
from collections import defaultdict, deque
from threading import Lock
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status

from app.core.settings import Settings, get_settings

WINDOW_SECONDS = 60.0


class RateLimiter:
    """Sliding one-minute window per client, held in memory for a single process."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow(self, client: str, limit: int, now: float | None = None) -> bool:
        current = time.monotonic() if now is None else now
        with self._lock:
            self._forget_idle(current)
            hits = self._hits[client]
            while hits and current - hits[0] >= WINDOW_SECONDS:
                hits.popleft()
            if len(hits) >= limit:
                return False
            hits.append(current)
            return True

    def _forget_idle(self, current: float) -> None:
        idle = [c for c, h in self._hits.items() if h and current - h[-1] >= WINDOW_SECONDS]
        for client in idle:
            del self._hits[client]


limiter = RateLimiter()


def limit_predictions(
    request: Request, settings: Annotated[Settings, Depends(get_settings)]
) -> None:
    client = request.client.host if request.client else "unknown"
    if not limiter.allow(client, settings.predictions_per_minute):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many scans in the last minute. Wait a moment and try again.",
        )
