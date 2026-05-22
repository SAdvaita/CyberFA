# pyrefly: ignore [missing-import]
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    PORT: int = 5000
    MONGODB_URI: str = Field(
        default="mongodb://127.0.0.1:27017/cyber_fa_gateway",
        validation_alias=AliasChoices("MONGODB_URI", "MONGODB_URL"),
    )
    JWT_SECRET: str = "cyber_fa_super_secret_key_2024"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 24
    RATE_LIMIT_PER_MINUTE: int = 100
    BLOCK_THRESHOLD_SCORE: float = 0.75

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings():
    return Settings()
