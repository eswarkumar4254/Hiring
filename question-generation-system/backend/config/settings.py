"""
config/settings.py — Standalone QGS Backend Configuration
"""
from __future__ import annotations
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    database_url: str = "sqlite:///./qgs.db"

    # JWT
    jwt_secret: str = "change-me-please"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 120

    # Admin seed account
    admin_email: str = "admin@qgs.local"
    admin_password: str = "Admin123!"

    # Groq AI
    groq_api_key: str = ""
    groq_api_keys: str = ""
    groq_model: str = "llama-3.3-70b-versatile"

    # CORS
    cors_origins: str = "http://localhost:3100,http://127.0.0.1:3100"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def groq_keys_list(self) -> list[str]:
        keys: list[str] = []
        for raw in (self.groq_api_keys or "").split(","):
            k = raw.strip()
            if k:
                keys.append(k)
        if self.groq_api_key and self.groq_api_key not in keys:
            keys.insert(0, self.groq_api_key)
        return keys


@lru_cache
def get_settings() -> Settings:
    return Settings()
