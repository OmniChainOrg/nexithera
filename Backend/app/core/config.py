import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    # Database
    # Render provisions a single DATABASE_URL. Keep the component settings as
    # a local-development fallback, but prefer the URL everywhere in
    # production so every service targets the same database.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    DATABASE_SSL: bool = os.getenv("DATABASE_SSL", "false").lower() == "true"
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://localhost:3001,https://nexithera-ui.onrender.com,https://nexithera-ui-dashboard.onrender.com,https://www.nexithera.com,https://nexithera.com",
        ).split(",")
        if origin.strip()
    ]
    DB_HOST: str = os.getenv("DB_HOST", "localhost")
    DB_PORT: str = os.getenv("DB_PORT", "5432")
    DB_USER: str = os.getenv("DB_USER", "genovate")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "genovate123")
    DB_NAME: str = os.getenv("DB_NAME", "genovate")
    
    # Storage (MinIO / S3)
    S3_ENDPOINT: str = os.getenv("S3_ENDPOINT", "localhost:9000")
    S3_ACCESS_KEY: str = os.getenv("S3_ACCESS_KEY", "minioadmin")
    S3_SECRET_KEY: str = os.getenv("S3_SECRET_KEY", "minioadmin")
    S3_BUCKET: str = os.getenv("S3_BUCKET", "genovate-assets")
    S3_USE_SSL: bool = os.getenv("S3_USE_SSL", "false").lower() == "true"
    
    # EpistemicOS — REAL MODE now
    EPISTEMICOS_URL: str = os.getenv("EPISTEMICOS_URL", "http://epistemicos:8000")
    EPISTEMICOS_MOCK_MODE: bool = os.getenv("EPISTEMICOS_MOCK_MODE", "false").lower() == "true"
    # KC-Settle gateway. Trust in proxy identity headers is off unless explicitly enabled.
    KC_SETTLE_SERVICE_TOKEN: str = os.getenv("KC_SETTLE_SERVICE_TOKEN", "")
    KC_SETTLE_TRUST_PROXY_HEADERS: bool = os.getenv("KC_SETTLE_TRUST_PROXY_HEADERS", "false").lower() == "true"
    # JSON object: {"<institution_id>": ["read", "submit", "policy_admin", "audit"]}. Empty means no access.
    KC_SETTLE_ACL: str = os.getenv("KC_SETTLE_ACL", "{}")
    EPISTEMICOS_API_KEY: str = os.getenv("EPISTEMICOS_API_KEY", "")
    EPISTEMICOS_TIMEOUT_INGEST: int = int(os.getenv("EPISTEMICOS_TIMEOUT_INGEST", "120"))
    EPISTEMICOS_TIMEOUT_SIMULATE: int = int(os.getenv("EPISTEMICOS_TIMEOUT_SIMULATE", "300"))

    # Feature flags for gradual rollout
    EPISTEMICOS_ENABLE_INGEST: bool = os.getenv("EPISTEMICOS_ENABLE_INGEST", "true").lower() == "true"
    EPISTEMICOS_ENABLE_SIMULATION: bool = os.getenv("EPISTEMICOS_ENABLE_SIMULATION", "true").lower() == "true"
    EPISTEMICOS_ENABLE_CXU: bool = os.getenv("EPISTEMICOS_ENABLE_CXU", "true").lower() == "true"
    
    # OpenAI
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o")
    OPENAI_MAX_TOKENS: int = int(os.getenv("OPENAI_MAX_TOKENS", "4096"))

    # Redis
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    
    # API
    API_VERSION: str = "v1"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"

settings = Settings()
