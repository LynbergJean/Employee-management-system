from fastapi import FastAPI
from app.router.health import router as health_router
from app.core.settings import settings

def create_app():
    app = FastAPI()
    app.state.settings = settings
    app.include_router(health_router)
    return app

app = create_app()