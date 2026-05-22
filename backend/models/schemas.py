from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


# --- Enums ---
class ThreatLevel(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class AttackType(str, Enum):
    brute_force = "brute_force"
    scraping = "scraping"
    ddos = "ddos"
    bot = "bot"
    unknown = "unknown"


class AnomalyType(str, Enum):
    traffic_spike = "traffic_spike"
    bot_behavior = "bot_behavior"
    brute_force = "brute_force"
    scraping = "scraping"
    unusual_pattern = "unusual_pattern"


class ActionTaken(str, Enum):
    none = "none"
    flagged = "flagged"
    rate_limited = "rate_limited"
    blocked = "blocked"


# --- Auth Schemas ---
class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    role: str


class AuthResponse(BaseModel):
    message: str
    token: str
    user: UserResponse


# --- Block IP ---
class BlockIPRequest(BaseModel):
    ip: str
    reason: Optional[str] = "Manually blocked by admin"
    threatLevel: Optional[ThreatLevel] = ThreatLevel.high
    duration: Optional[int] = 60  # minutes


class BlockedIPResponse(BaseModel):
    ip: str
    reason: str
    threatLevel: str
    riskScore: float
    totalRequests: int = 0
    attackType: str
    blockedAt: Optional[datetime] = None
    expiresAt: Optional[datetime] = None
    autoBlocked: bool
    active: bool


# --- Simulate ---
class SimulateRequest(BaseModel):
    ip: Optional[str] = None
    count: Optional[int] = 50


# --- Stats ---
class DashboardStats(BaseModel):
    totalRequests24h: int = 0
    blockedRequests24h: int = 0
    flaggedRequests24h: int = 0
    activeBlocks: int = 0
    totalAnomalies: int = 0
    requestsLastHour: int = 0
    requestsPerMinute: int = 0
    blockRate: float = 0
    mlEngineStatus: str = "integrated"
    lastUpdated: datetime


# --- ML ---
class MLFeatures(BaseModel):
    requests_per_minute: float = 0
    total_requests: float = 0
    unique_endpoints: float = 0
    endpoint_concentration: float = 0
    avg_time_between_requests: float = 0
    timing_variance: float = 0
    requests_in_window: float = 0
    error_rate: float = 0
    unique_user_agents: float = 1
    has_suspicious_headers: float = 0


class MLAnalysisResult(BaseModel):
    ip: str
    risk_score: float
    is_anomaly: bool
    attack_type: str
    reason: str
    cluster: int = -1
    cluster_label: str = "unknown"
