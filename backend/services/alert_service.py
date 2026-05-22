"""
WebSocket alert service using python-socketio.
"""
import socketio

# Create Socket.IO server (async mode for FastAPI)
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=["http://localhost:5173", "http://localhost:3000"],
)


@sio.event
async def connect(sid, environ):
    print(f"[WS] Dashboard client connected: {sid}")


@sio.event
async def disconnect(sid):
    print(f"[WS] Dashboard client disconnected: {sid}")


async def emit_alert(alert_data: dict):
    """Emit a security alert to all connected dashboard clients."""
    import time
    alert_data["id"] = f"{int(time.time())}{id(alert_data) % 10000:04d}"
    await sio.emit("security_alert", alert_data)


async def emit_traffic(traffic_data: dict):
    """Emit live traffic data."""
    await sio.emit("live_traffic", traffic_data)


async def emit_stats(stats: dict):
    """Emit system stats update."""
    await sio.emit("system_stats", stats)
