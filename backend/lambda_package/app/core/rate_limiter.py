import time
from collections import defaultdict
from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse

LOGIN_RATE_LIMIT = 5
REGISTER_RATE_LIMIT = 3
WINDOW_SECONDS = 60

# Store: {key: [timestamps]}
_rate_limit_store: dict[str, list[float]] = defaultdict(list)


def _get_client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _check_rate_limit(key: str, limit: int) -> tuple[bool, int]:
    now = time.time()
    window_start = now - WINDOW_SECONDS
    # Clean old entries
    _rate_limit_store[key] = [t for t in _rate_limit_store[key] if t > window_start]
    if len(_rate_limit_store[key]) >= limit:
        oldest = _rate_limit_store[key][0]
        retry_after = int(oldest + WINDOW_SECONDS - now) + 1
        return False, retry_after
    _rate_limit_store[key].append(now)
    return True, 0


def reset_rate_limits():
    _rate_limit_store.clear()


async def rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    method = request.method

    if method == "POST" and path == "/auth/login":
        key = f"login:{_get_client_ip(request)}"
        allowed, retry_after = _check_rate_limit(key, LOGIN_RATE_LIMIT)
        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Too many login attempts. Please try again later."},
                headers={"Retry-After": str(retry_after)},
            )

    elif method == "POST" and path == "/auth/register":
        key = f"register:{_get_client_ip(request)}"
        allowed, retry_after = _check_rate_limit(key, REGISTER_RATE_LIMIT)
        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Too many registration attempts. Please try again later."},
                headers={"Retry-After": str(retry_after)},
            )

    return await call_next(request)
