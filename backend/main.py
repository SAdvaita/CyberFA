"""
CyberFA — Context-Aware API Abuse Detection Gateway
Main FastAPI application entry point.
"""
import asyncio
from contextlib import asynccontextmanager

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config.database import connect_db, close_db
from config.settings import get_settings
from middleware.api_security import APISecurityMiddleware, refresh_blocked_cache
from routes.auth import router as auth_router
from routes.dashboard import router as dashboard_router
from routes.simulate import router as simulate_router
from routes.protected_api import router as protected_api_router
from services.alert_service import sio

settings = get_settings()


# --- Lifespan ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await connect_db()
    await refresh_blocked_cache()

    # Background task: refresh blocked IP cache every 30s
    async def cache_refresher():
        while True:
            await asyncio.sleep(30)
            await refresh_blocked_cache()

    task = asyncio.create_task(cache_refresher())

    print(f"\n== Context-Aware API Abuse Detection Gateway ==")
    print(f"   FastAPI server on port {settings.PORT}")
    print(f"   MongoDB: {settings.MONGODB_URI}")
    print(f"   ML Engine: Integrated (scikit-learn)")
    print(f"================================================\n")

    yield

    # Shutdown
    task.cancel()
    await close_db()


# --- Create FastAPI app ---
app = FastAPI(
    title="CyberFA — API Abuse Detection Gateway",
    description="Context-aware API security with ML-powered anomaly detection",
    version="1.0.0",
    lifespan=lifespan,
)

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Security Middleware ---
app.add_middleware(APISecurityMiddleware)

# --- Routes ---
app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(simulate_router)
app.include_router(protected_api_router)


@app.get("/health", tags=["Health"])
async def health():
    import time
    return {"status": "online", "framework": "FastAPI", "timestamp": time.time()}


# --- Mount Socket.IO ---
socket_app = socketio.ASGIApp(sio, app)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:socket_app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=True,
        log_level="info",
    )
