"""NanoForge simulation endpoint.

The orchestrator lives in EpistemicOS (kernel/nanoforge.py) and is injected
through `get_nanoforge_runner`, so this service does not import the kernel
package directly.
"""

from typing import Any, Mapping, Protocol

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/nanoforge", tags=["nanoforge"])


class SimulationRunner(Protocol):
    async def run_simulation(
        self, target_shape: str, params: Mapping[str, Any]
    ) -> list[dict[str, Any]]: ...


class SimulationRequest(BaseModel):
    target_shape: str
    strand_length: int = 32
    crossover_prob: float = 25.0
    folding_stability: float = 0.0
    attraction_strength: float = 1.0


class DesignResult(BaseModel):
    sequence: str
    posterior_probability: float
    gibbs_energy: float


class SimulationResponse(BaseModel):
    status: str
    design: DesignResult | None = None
    reason: str | None = None


_runner: SimulationRunner | None = None


def set_nanoforge_runner(runner: SimulationRunner | None) -> None:
    global _runner
    _runner = runner


def get_nanoforge_runner() -> SimulationRunner:
    if _runner is None:
        raise HTTPException(status_code=503, detail="NanoForge runner is not configured")
    return _runner


@router.post("/simulate", response_model=SimulationResponse)
async def simulate_nanobot(
    req: SimulationRequest,
    runner: SimulationRunner = Depends(get_nanoforge_runner),
) -> SimulationResponse:
    results = await runner.run_simulation(
        target_shape=req.target_shape,
        params=req.model_dump(),
    )
    if results:
        return SimulationResponse(status="SUCCESS", design=DesignResult(**results[0]))
    return SimulationResponse(
        status="FAILED",
        reason="No designs passed the Bayesian + Physics verification.",
    )
