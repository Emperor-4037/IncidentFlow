from fastapi import APIRouter

from api.routes import auth, incidents, users, dashboard

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(incidents.router)
api_router.include_router(users.router)
api_router.include_router(dashboard.router)
