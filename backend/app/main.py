from contextlib import asynccontextmanager
import logging
import os
from fastapi import FastAPI
from mangum import Mangum
from app.routes.health import router as health_router
from app.routes.employees import router as employees_router
from app.routes.auth import router as auth_router
from app.routes.users import router as users_router
from app.core.settings import settings
from app.core.rate_limiter import rate_limit_middleware
from app.db.mongo_db import ensure_indexes, close_client
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await ensure_indexes()
    except Exception:
        logging.getLogger(__name__).warning("Could not migrate or index the database at startup", exc_info=True)
    yield
    try:
        await close_client()
    except Exception:
        pass


def create_app():
    app = FastAPI(lifespan=lifespan)
    app.state.settings = settings
    app.add_middleware(BaseHTTPMiddleware, dispatch=rate_limit_middleware)
    allowed_origins = os.environ.get("ALLOWED_ORIGINS", "*").split(",")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(employees_router)
    app.include_router(auth_router)
    app.include_router(users_router)
    return app

app = create_app()
handler = Mangum(app, lifespan="off")