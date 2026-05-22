"""
Dashboard API routes — stats, traffic, blocked IPs, anomalies, heatmap, top IPs.
"""
from fastapi import APIRouter
from datetime import datetime, timedelta
from config.database import get_db

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
async def get_stats():
    db = get_db()
    now = datetime.utcnow()
    day_ago = now - timedelta(hours=24)
    hour_ago = now - timedelta(hours=1)

    total_24h = await db.request_logs.count_documents({"timestamp": {"$gte": day_ago}})
    blocked_24h = await db.request_logs.count_documents({"timestamp": {"$gte": day_ago}, "blocked": True})
    flagged_24h = await db.request_logs.count_documents({"timestamp": {"$gte": day_ago}, "flagged": True})
    active_blocks = await db.blocked_ips.count_documents({"active": True})
    anomalies = await db.anomaly_records.count_documents({"detectedAt": {"$gte": day_ago}})
    last_hour = await db.request_logs.count_documents({"timestamp": {"$gte": hour_ago}})

    rate = round((blocked_24h / total_24h * 100), 2) if total_24h > 0 else 0

    return {
        "totalRequests24h": total_24h,
        "blockedRequests24h": blocked_24h,
        "flaggedRequests24h": flagged_24h,
        "activeBlocks": active_blocks,
        "totalAnomalies": anomalies,
        "requestsLastHour": last_hour,
        "requestsPerMinute": round(last_hour / 60),
        "blockRate": rate,
        "mlEngineStatus": "integrated",
        "lastUpdated": now.isoformat(),
    }


@router.get("/traffic")
async def get_traffic(period: str = "1h", limit: int = 100):
    db = get_db()
    periods = {"5m": 5, "15m": 15, "1h": 60, "6h": 360, "24h": 1440}
    mins = periods.get(period, 60)
    since = datetime.utcnow() - timedelta(minutes=mins)

    cursor = db.request_logs.find(
        {"timestamp": {"$gte": since}},
        {"_id": 0, "ip": 1, "method": 1, "endpoint": 1, "statusCode": 1,
         "responseTime": 1, "riskScore": 1, "flagged": 1, "blocked": 1, "timestamp": 1},
    ).sort("timestamp", -1).limit(limit)

    results = []
    async for doc in cursor:
        doc["timestamp"] = doc["timestamp"].isoformat() if isinstance(doc["timestamp"], datetime) else doc["timestamp"]
        results.append(doc)
    return results


@router.get("/traffic-chart")
async def get_traffic_chart(period: str = "1h"):
    db = get_db()
    periods = {"1h": (60, 1), "6h": (360, 5), "24h": (1440, 30)}
    total_mins, bucket = periods.get(period, (60, 1))
    since = datetime.utcnow() - timedelta(minutes=total_mins)

    pipeline = [
        {"$match": {"timestamp": {"$gte": since}}},
        {"$group": {
            "_id": {
                "$toDate": {
                    "$subtract": [
                        {"$toLong": "$timestamp"},
                        {"$mod": [{"$toLong": "$timestamp"}, bucket * 60000]},
                    ]
                }
            },
            "total": {"$sum": 1},
            "blocked": {"$sum": {"$cond": ["$blocked", 1, 0]}},
            "flagged": {"$sum": {"$cond": ["$flagged", 1, 0]}},
            "avgRisk": {"$avg": "$riskScore"},
        }},
        {"$sort": {"_id": 1}},
    ]

    results = []
    async for doc in db.request_logs.aggregate(pipeline):
        results.append({
            "timestamp": doc["_id"].isoformat() if isinstance(doc["_id"], datetime) else str(doc["_id"]),
            "total": doc["total"],
            "blocked": doc["blocked"],
            "flagged": doc["flagged"],
            "avgRisk": round(doc.get("avgRisk", 0) or 0, 3),
        })
    return results


@router.get("/blocked-ips")
async def get_blocked_ips(page: int = 1, limit: int = 50, active: str = "true"):
    db = get_db()
    query = {}
    if active is not None:
        query["active"] = active.lower() == "true"

    total = await db.blocked_ips.count_documents(query)
    cursor = db.blocked_ips.find(query, {"_id": 0}).sort("blockedAt", -1).skip((page - 1) * limit).limit(limit)
    items = []
    async for doc in cursor:
        if "blockedAt" in doc and isinstance(doc["blockedAt"], datetime):
            doc["blockedAt"] = doc["blockedAt"].isoformat()
        if "expiresAt" in doc and isinstance(doc.get("expiresAt"), datetime):
            doc["expiresAt"] = doc["expiresAt"].isoformat()
        items.append(doc)

    return {"blockedIPs": items, "total": total, "page": page, "pages": (total + limit - 1) // limit}


@router.post("/block-ip")
async def block_ip(body: dict):
    db = get_db()
    ip = body.get("ip")
    if not ip:
        return {"error": "IP address is required"}

    duration = body.get("duration", 60)
    expires = datetime.utcnow() + timedelta(minutes=duration) if duration else None

    await db.blocked_ips.update_one(
        {"ip": ip},
        {"$set": {
            "ip": ip,
            "reason": body.get("reason", "Manually blocked by admin"),
            "threatLevel": body.get("threatLevel", "high"),
            "riskScore": 1.0, "attackType": "unknown",
            "autoBlocked": False, "active": True,
            "blockedAt": datetime.utcnow(),
            "expiresAt": expires,
        }},
        upsert=True,
    )
    # Update cache
    from middleware.api_security import blocked_ip_cache
    blocked_ip_cache.add(ip)
    return {"message": f"IP {ip} blocked successfully"}


@router.delete("/unblock-ip/{ip}")
async def unblock_ip(ip: str):
    db = get_db()
    await db.blocked_ips.update_one({"ip": ip}, {"$set": {"active": False}})
    from middleware.api_security import blocked_ip_cache
    blocked_ip_cache.discard(ip)
    return {"message": f"IP {ip} unblocked successfully"}


@router.get("/anomalies")
async def get_anomalies(page: int = 1, limit: int = 50, severity: str = None):
    db = get_db()
    query = {}
    if severity:
        query["severity"] = severity

    total = await db.anomaly_records.count_documents(query)
    cursor = db.anomaly_records.find(query, {"_id": 0}).sort("detectedAt", -1).skip((page - 1) * limit).limit(limit)
    items = []
    async for doc in cursor:
        if "detectedAt" in doc and isinstance(doc["detectedAt"], datetime):
            doc["detectedAt"] = doc["detectedAt"].isoformat()
        items.append(doc)

    return {"anomalies": items, "total": total, "page": page, "pages": (total + limit - 1) // limit}


@router.get("/heatmap")
async def get_heatmap():
    db = get_db()
    since = datetime.utcnow() - timedelta(hours=24)

    pipeline = [
        {"$match": {"timestamp": {"$gte": since}}},
        {"$group": {
            "_id": {"endpoint": "$endpoint", "hour": {"$hour": "$timestamp"}},
            "count": {"$sum": 1},
            "avgRisk": {"$avg": "$riskScore"},
            "blockedCount": {"$sum": {"$cond": ["$blocked", 1, 0]}},
        }},
        {"$sort": {"count": -1}},
    ]
    results = []
    async for doc in db.request_logs.aggregate(pipeline):
        results.append({
            "endpoint": doc["_id"]["endpoint"],
            "hour": doc["_id"]["hour"],
            "count": doc["count"],
            "avgRisk": round(doc.get("avgRisk", 0) or 0, 3),
            "blockedCount": doc["blockedCount"],
        })
    return results


@router.get("/top-ips")
async def get_top_ips():
    db = get_db()
    since = datetime.utcnow() - timedelta(hours=1)

    pipeline = [
        {"$match": {"timestamp": {"$gte": since}}},
        {"$group": {
            "_id": "$ip",
            "totalRequests": {"$sum": 1},
            "avgRisk": {"$avg": "$riskScore"},
            "flaggedCount": {"$sum": {"$cond": ["$flagged", 1, 0]}},
            "blockedCount": {"$sum": {"$cond": ["$blocked", 1, 0]}},
            "endpoints": {"$addToSet": "$endpoint"},
        }},
        {"$sort": {"totalRequests": -1}},
        {"$limit": 20},
    ]
    results = []
    async for doc in db.request_logs.aggregate(pipeline):
        results.append({
            "ip": doc["_id"],
            "totalRequests": doc["totalRequests"],
            "avgRisk": round(doc.get("avgRisk", 0) or 0, 3),
            "flaggedCount": doc["flaggedCount"],
            "blockedCount": doc["blockedCount"],
            "uniqueEndpoints": len(doc["endpoints"]),
        })
    return results
