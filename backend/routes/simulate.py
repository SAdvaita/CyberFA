"""
Simulation routes — generate fake traffic for testing and demo.
"""
from fastapi import APIRouter
from datetime import datetime, timedelta
from config.database import get_db
from services.alert_service import emit_alert, emit_traffic
import random
import math

router = APIRouter(prefix="/api/simulate", tags=["Simulate"])


@router.post("/normal-traffic")
async def simulate_normal(body: dict = None):
    body = body or {}
    count = body.get("count", 50)
    db = get_db()
    endpoints = ["/api/products", "/api/users", "/api/orders", "/api/search", "/api/categories"]
    methods = ["GET", "GET", "GET", "POST", "GET"]
    logs = []

    for _ in range(count):
        idx = random.randint(0, len(endpoints) - 1)
        logs.append({
            "ip": f"192.168.1.{random.randint(1, 254)}",
            "method": methods[idx],
            "endpoint": endpoints[idx],
            "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            "statusCode": 200,
            "responseTime": random.randint(50, 250),
            "riskScore": round(random.random() * 0.2, 3),
            "flagged": False,
            "blocked": False,
            "timestamp": datetime.utcnow() - timedelta(seconds=random.randint(0, 3600)),
        })

    if db is not None:
        await db.request_logs.insert_many(logs)

    for log in logs[-5:]:
        await emit_traffic({
            "ip": log["ip"], "method": log["method"], "endpoint": log["endpoint"],
            "statusCode": 200, "responseTime": log["responseTime"],
            "riskScore": log["riskScore"], "flagged": False,
            "timestamp": datetime.utcnow().isoformat(),
        })

    return {"message": f"Generated {count} normal traffic logs", "count": count}


@router.post("/brute-force")
async def simulate_brute_force(body: dict = None):
    body = body or {}
    ip = body.get("ip", "10.0.0.99")
    count = body.get("count", 300)
    db = get_db()
    logs = []

    for i in range(count):
        logs.append({
            "ip": ip,
            "method": "POST",
            "endpoint": "/api/auth/login",
            "userAgent": "python-requests/2.28.0",
            "statusCode": 401,
            "responseTime": random.randint(10, 50),
            "riskScore": round(0.7 + random.random() * 0.3, 3),
            "flagged": True,
            "blocked": i > 200,
            "timestamp": datetime.utcnow() - timedelta(milliseconds=(count - i) * 200),
        })

    if db is not None:
        await db.request_logs.insert_many(logs)

        await db.anomaly_records.insert_one({
            "ip": ip, "endpoint": "/api/auth/login",
            "anomalyType": "brute_force", "severity": "critical",
            "riskScore": 0.95,
            "features": {"requestsPerMinute": count, "uniformTiming": True},
            "description": f"Brute force: {count} login attempts from {ip}",
            "actionTaken": "blocked", "resolved": False,
            "detectedAt": datetime.utcnow(),
        })

        await db.blocked_ips.update_one(
            {"ip": ip},
            {"$set": {
                "ip": ip, "reason": f"Brute force: {count} login attempts",
                "threatLevel": "critical", "riskScore": 0.95,
                "totalRequests": count, "attackType": "brute_force",
                "autoBlocked": True, "active": True,
                "blockedAt": datetime.utcnow(),
                "expiresAt": datetime.utcnow() + timedelta(hours=1),
            }},
            upsert=True,
        )

    from middleware.api_security import blocked_ip_cache
    blocked_ip_cache.add(ip)

    await emit_alert({
        "type": "ip_blocked", "ip": ip, "riskScore": 0.95,
        "reason": f"Brute force: {count} login attempts",
        "attackType": "brute_force", "timestamp": datetime.utcnow().isoformat(),
    })

    return {"message": f"Simulated brute force from {ip}", "ip": ip, "count": count, "action": "blocked", "threatLevel": "critical"}


@router.post("/scraping")
async def simulate_scraping(body: dict = None):
    body = body or {}
    ip = body.get("ip", "10.0.0.88")
    count = body.get("count", 200)
    db = get_db()
    endpoints = [f"/api/products/{i+1}" for i in range(100)]
    logs = []

    for i in range(count):
        logs.append({
            "ip": ip,
            "method": "GET",
            "endpoint": endpoints[i % len(endpoints)],
            "userAgent": "Scrapy/2.11.0",
            "statusCode": 200,
            "responseTime": random.randint(5, 30),
            "riskScore": round(0.6 + random.random() * 0.3, 3),
            "flagged": True,
            "blocked": False,
            "timestamp": datetime.utcnow() - timedelta(milliseconds=(count - i) * 300),
        })

    if db is not None:
        await db.request_logs.insert_many(logs)

        await db.anomaly_records.insert_one({
            "ip": ip, "anomalyType": "scraping", "severity": "high",
            "riskScore": 0.82,
            "features": {"requestsPerMinute": count, "uniqueEndpoints": 100},
            "description": f"Scraping: {count} product page requests from {ip}",
            "actionTaken": "flagged", "resolved": False,
            "detectedAt": datetime.utcnow(),
        })

    await emit_alert({
        "type": "suspicious_activity", "ip": ip, "riskScore": 0.82,
        "reason": f"Scraping: crawling {len(endpoints)} product pages",
        "attackType": "scraping", "timestamp": datetime.utcnow().isoformat(),
    })

    return {"message": f"Simulated scraping from {ip}", "ip": ip, "count": count, "action": "flagged"}


@router.post("/ddos")
async def simulate_ddos():
    db = get_db()
    attacker_ips = [f"172.16.{random.randint(0,255)}.{random.randint(1,254)}" for _ in range(20)]
    logs = []

    for ip in attacker_ips:
        for _ in range(50):
            logs.append({
                "ip": ip, "method": "GET", "endpoint": "/",
                "userAgent": "Mozilla/5.0", "statusCode": 503,
                "responseTime": random.randint(2000, 5000),
                "riskScore": round(0.85 + random.random() * 0.15, 3),
                "flagged": True, "blocked": True,
                "timestamp": datetime.utcnow() - timedelta(seconds=random.randint(0, 60)),
            })

    if db is not None:
        await db.request_logs.insert_many(logs)

        for ip in attacker_ips:
            await db.blocked_ips.update_one(
                {"ip": ip},
                {"$set": {
                    "ip": ip, "reason": "DDoS participation",
                    "threatLevel": "critical", "riskScore": 0.92,
                    "totalRequests": 50, "attackType": "ddos",
                    "autoBlocked": True, "active": True,
                    "blockedAt": datetime.utcnow(),
                }},
                upsert=True,
            )

        await db.anomaly_records.insert_one({
            "ip": attacker_ips[0], "anomalyType": "traffic_spike",
            "severity": "critical", "riskScore": 0.95,
            "features": {"attackerCount": len(attacker_ips), "totalRequests": len(logs)},
            "description": f"DDoS: {len(attacker_ips)} coordinated IPs, {len(logs)} requests",
            "actionTaken": "blocked", "resolved": False,
            "detectedAt": datetime.utcnow(),
        })

    from middleware.api_security import blocked_ip_cache
    for ip in attacker_ips:
        blocked_ip_cache.add(ip)

    await emit_alert({
        "type": "ip_blocked", "ip": f"{len(attacker_ips)} IPs",
        "riskScore": 0.95,
        "reason": f"DDoS: {len(attacker_ips)} coordinated IPs",
        "attackType": "ddos", "timestamp": datetime.utcnow().isoformat(),
    })

    return {"message": f"Simulated DDoS from {len(attacker_ips)} IPs", "attackerCount": len(attacker_ips), "totalRequests": len(logs)}


@router.delete("/reset")
async def reset_data():
    db = get_db()
    if db is not None:
        await db.request_logs.delete_many({})
        await db.blocked_ips.delete_many({})
        await db.anomaly_records.delete_many({})
    from middleware.api_security import blocked_ip_cache
    blocked_ip_cache.clear()
    return {"message": "All simulation data cleared"}
