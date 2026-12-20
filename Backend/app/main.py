from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from .core.database import db
from .core.config import settings
from .core.storage import storage
from .bootstrap import bootstrap_nanoforge, bootstrap_neuroforge
from .api import (
    programs,
    assets,
    health,
    evidence,
    hypotheses,
    candidates,
    agents,
    guardian,
    simulations,
    advanced_simulations,
    analysis,
    forecast,
    chronothera,
    provisioning,
    spend,
    websocket,
    nanoforge,
    neuroforge,
    partnerships,
    kc_settle,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup
    await db.init()
    bootstrap_nanoforge()
    bootstrap_neuroforge()
    try:
        await storage.init()
        print("✅ Database and storage initialized")
    except Exception as e:
        print(f"⚠️  Storage unavailable, continuing without it: {e}")
    yield
    # Shutdown
    await db.close()
    print("👋 Shutting down")

app = FastAPI(
    title="Genovate API",
    description="NexiThera's internal drug-discovery workbench",
    version="0.1.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(health.router, prefix="/api/v1", tags=["health"])
app.include_router(programs.router, prefix="/api/v1")
app.include_router(assets.router, prefix="/api/v1")
app.include_router(evidence.router, prefix="/api/v1")
app.include_router(hypotheses.router, prefix="/api/v1")
app.include_router(candidates.router, prefix="/api/v1")
app.include_router(agents.router, prefix="/api/v1")
app.include_router(guardian.router, prefix="/api/v1")
app.include_router(simulations.router, prefix="/api/v1")
app.include_router(advanced_simulations.router, prefix="/api/v1")
app.include_router(analysis.router, prefix="/api/v1")
app.include_router(forecast.router, prefix="/api/v1")
app.include_router(chronothera.router, prefix="/api/v1")
app.include_router(provisioning.router, prefix="/api/v1")
app.include_router(spend.router, prefix="/api/v1")
app.include_router(nanoforge.router, prefix="/api/v1")
app.include_router(neuroforge.router, prefix="/api/v1")
# Partnerships is a global dashboard resource. The router retains its
# historical `/dashboard/program/partnerships` API path for compatibility with
# existing clients while the UI page itself lives at `/partnerships`.
app.include_router(partnerships.router, prefix="/api/v1")
# KC-Settle gateway: routes already carry the /v1/kc-settle prefix (spec path).
app.include_router(kc_settle.router)
# WebSocket routes are mounted at the root (no /api/v1 prefix) since the
# frontend already speaks `/ws/program/{program_id}` (PR #8).
app.include_router(websocket.router)

@app.get("/")
async def root():
    return {"service": "Genovate", "status": "operational", "version": "0.1.0"}
