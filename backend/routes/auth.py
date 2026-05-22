"""
Auth routes — login, register, profile.
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import bcrypt
from jose import JWTError, jwt
from datetime import datetime, timedelta
from models.schemas import LoginRequest, RegisterRequest, AuthResponse, UserResponse
from config.settings import get_settings

router = APIRouter(prefix="/api/auth", tags=["Auth"])
settings = get_settings()
security = HTTPBearer()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


# In-memory user store
admin_users = []


def _init_admin():
    if not admin_users:
        admin_users.append({
            "id": "1",
            "username": "admin",
            "email": "admin@cyberfa.com",
            "password": hash_password("admin123"),
            "role": "admin",
            "createdAt": datetime.utcnow().isoformat(),
        })

_init_admin()


def create_token(data: dict) -> str:
    expire = datetime.utcnow() + timedelta(hours=settings.JWT_EXPIRE_HOURS)
    return jwt.encode({**data, "exp": expire}, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@router.post("/login", response_model=AuthResponse)
async def login(body: LoginRequest):
    user = next((u for u in admin_users if u["email"] == body.email), None)
    if not user or not verify_password(body.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token({"id": user["id"], "email": user["email"], "role": user["role"]})
    return AuthResponse(
        message="Login successful",
        token=token,
        user=UserResponse(id=user["id"], username=user["username"], email=user["email"], role=user["role"]),
    )


@router.post("/register", response_model=AuthResponse, status_code=201)
async def register(body: RegisterRequest):
    if any(u["email"] == body.email for u in admin_users):
        raise HTTPException(status_code=409, detail="User already exists")

    new_user = {
        "id": str(len(admin_users) + 1),
        "username": body.username,
        "email": body.email,
        "password": hash_password(body.password),
        "role": "admin",
        "createdAt": datetime.utcnow().isoformat(),
    }
    admin_users.append(new_user)
    token = create_token({"id": new_user["id"], "email": new_user["email"], "role": new_user["role"]})
    return AuthResponse(
        message="Registration successful",
        token=token,
        user=UserResponse(id=new_user["id"], username=new_user["username"], email=new_user["email"], role=new_user["role"]),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(payload: dict = Depends(verify_token)):
    user = next((u for u in admin_users if u["id"] == payload.get("id")), None)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(id=user["id"], username=user["username"], email=user["email"], role=user["role"])
