from motor.motor_asyncio import AsyncIOMotorClient
from config.settings import get_settings

settings = get_settings()

client: AsyncIOMotorClient = None
db = None


async def connect_db():
    global client, db
    client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = client.get_default_database()
    # Create indexes
    await db.request_logs.create_index([("timestamp", -1)])
    await db.request_logs.create_index([("ip", 1), ("endpoint", 1), ("timestamp", -1)])
    await db.request_logs.create_index([("timestamp", 1)], expireAfterSeconds=2592000)
    await db.blocked_ips.create_index([("ip", 1)], unique=True)
    await db.blocked_ips.create_index([("expiresAt", 1)], expireAfterSeconds=0)
    await db.anomaly_records.create_index([("detectedAt", -1)])
    print("[OK] MongoDB Connected")


async def close_db():
    global client
    if client:
        client.close()
        print("[CLOSED] MongoDB Disconnected")


def get_db():
    return db
