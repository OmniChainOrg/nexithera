"""NeuroForge endpoints: batch scan ingestion, decline simulation, intervention planning.

The orchestrator lives in EpistemicOS (kernel/neuroforge.py) and is injected
through `get_neuroforge_runner`, so this service does not import the kernel
package directly. Runners return plain dicts matching the response models below.
"""

from typing import Any, Mapping, Protocol

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.services.samd_anchor import SamdAnchorError

router = APIRouter(prefix="/neuroforge", tags=["neuroforge"])


class NeuroForgeRunner(Protocol):
    async def ingest_scan(self, patient_id: str, mri_data: Mapping[str, Any], zone_id: str) -> dict[str, Any]: ...

    async def simulate_decline(self, patient_id: str, years: int) -> dict[str, Any]: ...

    async def plan_intervention(self, patient_id: str) -> dict[str, Any]: ...

    async def sync_to_chain(self, patient_id: str) -> dict[str, Any]: ...


class ScanRequest(BaseModel):
    patient_id: str
    mri_data: dict[str, Any]
    zone_id: str = "zone_alzheimers_baseline"


class ScanResponse(BaseModel):
    status: str
    twin_id: str
    nodes: int


class SimulationRequest(BaseModel):
    patient_id: str
    years: int = Field(default=10, ge=1, le=50)


class CognitiveRiskResponse(BaseModel):
    memory_loop_integrity: float = Field(ge=0.0, le=1.0)
    attention_system_drift: float = Field(ge=0.0, le=1.0)
    self_continuity_fragmentation: float = Field(ge=0.0, le=1.0)


class TrajectoryResponse(BaseModel):
    patient_id: str
    years_projected: int
    swarm_coherence: list[float]
    risk_breakdown: CognitiveRiskResponse
    resilience_index: float = Field(ge=0.0, le=1.0)


class SyncResponse(BaseModel):
    status: str
    tx_id: str
    record_id: str
    patient_hash: str
    twin_state_hash: str


class InterventionResponse(BaseModel):
    target_protein: str
    expected_benefit_years: float
    protocol_id: str


_runner: NeuroForgeRunner | None = None


def set_neuroforge_runner(runner: NeuroForgeRunner | None) -> None:
    global _runner
    _runner = runner


def get_neuroforge_runner() -> NeuroForgeRunner:
    if _runner is None:
        raise HTTPException(status_code=503, detail="NeuroForge runner is not configured")
    return _runner


@router.post("/ingest", response_model=ScanResponse)
async def ingest_scan(
    req: ScanRequest,
    runner: NeuroForgeRunner = Depends(get_neuroforge_runner),
) -> ScanResponse:
    result = await runner.ingest_scan(req.patient_id, req.mri_data, req.zone_id)
    return ScanResponse(**result)


@router.post("/simulate", response_model=TrajectoryResponse)
async def simulate(
    req: SimulationRequest,
    runner: NeuroForgeRunner = Depends(get_neuroforge_runner),
) -> TrajectoryResponse:
    try:
        result = await runner.simulate_decline(req.patient_id, req.years)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return TrajectoryResponse(**result)


@router.get("/intervention/{patient_id}", response_model=InterventionResponse)
async def get_intervention(
    patient_id: str,
    runner: NeuroForgeRunner = Depends(get_neuroforge_runner),
) -> InterventionResponse:
    try:
        result = await runner.plan_intervention(patient_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return InterventionResponse(**result)


@router.post("/sync/{patient_id}", response_model=SyncResponse)
async def sync_to_chain(
    patient_id: str,
    runner: NeuroForgeRunner = Depends(get_neuroforge_runner),
) -> SyncResponse:
    try:
        result = await runner.sync_to_chain(patient_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except SamdAnchorError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return SyncResponse(**result)
