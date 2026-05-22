"""
API Security middleware — intercepts requests, tracks IPs, calls ML, auto-blocks.
"""
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from datetime import datetime
from config.database import get_db
from services.ip_tracker import ip_tracker
from services.ml_service import analyze_request
from services.alert_service import emit_alert, emit_traffic
from config.settings import get_settings
import time
import json

settings = get_settings()

# In-memory blocked IP cache
blocked_ip_cache: set = set()


async def refresh_blocked_cache():
    """Refresh blocked IP set from DB."""
    global blocked_ip_cache
    db = get_db()
    if db is None:
        return
    try:
        cursor = db.blocked_ips.find({"active": True}, {"ip": 1})
        ips = set()
        async for doc in cursor:
            ips.add(doc["ip"])
        blocked_ip_cache = ips
    except Exception as e:
        print(f"Cache refresh error: {e}")


class APISecurityMiddleware(BaseHTTPMiddleware):
    # Skip security for these paths
    SKIP_PATHS = {"/health", "/api/auth/login", "/api/auth/register", "/api/auth/me",
                  "/docs", "/openapi.json", "/redoc", "/socket.io"}

    async def dispatch(self, request: Request, call_next):
        path = request.url.path

        # Skip middleware for non-protected routes
        if any(path.startswith(p) for p in self.SKIP_PATHS):
            return await call_next(request)
        if path.startswith("/api/dashboard") or path.startswith("/api/simulate"):
            return await call_next(request)

        start = time.time()
        client_ip = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        if not client_ip:
            client_ip = request.client.host if request.client else "0.0.0.0"
        client_ip = client_ip.replace("::ffff:", "")

        # 1. Check blocked
        if client_ip in blocked_ip_cache:
            return Response(
                content=json.dumps({"error": "Access Denied", "message": "Your IP has been blocked."}),
                status_code=403, media_type="application/json",
            )

        # 2. Track IP
        ip_data = ip_tracker.track(client_ip, request.method, path)

        # 3. Prepare log
        log_entry = {
            "ip": client_ip,
            "method": request.method,
            "endpoint": path,
            "userAgent": request.headers.get("user-agent", "unknown"),
            "riskScore": 0,
            "flagged": False,
            "blocked": False,
            "timestamp": datetime.utcnow(),
        }

        # 4. ML analysis if enough requests
        if ip_data["requests_in_window"] >= 10:
            try:
                ml_result = analyze_request(client_ip, ip_data)
                log_entry["riskScore"] = ml_result["risk_score"]
                log_entry["flagged"] = ml_result["risk_score"] > 0.5

                if ml_result["risk_score"] >= settings.BLOCK_THRESHOLD_SCORE:
                    db = get_db()
                    if db:
                        await db.blocked_ips.update_one(
                            {"ip": client_ip},
                            {"$set": {
                                "ip": client_ip,
                                "reason": ml_result.get("reason", "ML anomaly"),
                                "threatLevel": "critical" if ml_result["risk_score"] >= 0.9 else "high",
                                "riskScore": ml_result["risk_score"],
                                "totalRequests": ip_data["total_requests"],
                                "attackType": ml_result.get("attack_type", "unknown"),
                                "autoBlocked": True, "active": True,
                                "blockedAt": datetime.utcnow(),
                            }},
                            upsert=True,
                        )
                    blocked_ip_cache.add(client_ip)
                    log_entry["blocked"] = True

                    await emit_alert({
                        "type": "ip_blocked", "ip": client_ip,
                        "riskScore": ml_result["risk_score"],
                        "reason": ml_result.get("reason"),
                        "attackType": ml_result.get("attack_type"),
                        "timestamp": datetime.utcnow().isoformat(),
                    })

                    # Save log and return 403
                    db2 = get_db()
                    if db2:
                        await db2.request_logs.insert_one(log_entry)
                    return Response(
                        content=json.dumps({"error": "Access Denied", "message": "Suspicious activity detected."}),
                        status_code=403, media_type="application/json",
                    )

                if log_entry["flagged"]:
                    await emit_alert({
                        "type": "suspicious_activity", "ip": client_ip,
                        "riskScore": ml_result["risk_score"],
                        "reason": ml_result.get("reason"),
                        "timestamp": datetime.utcnow().isoformat(),
                    })
            except Exception as e:
                print(f"ML analysis error: {e}")

        # 5. Process request
        response = await call_next(request)

        # 6. Log response
        elapsed = int((time.time() - start) * 1000)
        log_entry["statusCode"] = response.status_code
        log_entry["responseTime"] = elapsed

        db = get_db()
        if db:
            try:
                await db.request_logs.insert_one(log_entry)
            except Exception:
                pass

        await emit_traffic({
            "ip": client_ip, "method": request.method, "endpoint": path,
            "statusCode": response.status_code, "responseTime": elapsed,
            "riskScore": log_entry["riskScore"], "flagged": log_entry["flagged"],
            "timestamp": datetime.utcnow().isoformat(),
        })

        return response
