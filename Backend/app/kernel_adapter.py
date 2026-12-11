"""In-process stand-in for the EpistemicOS NeuroForge kernel.

Used only when EPISTEMICOS_KERNEL_PATH is unset. It provides the components the
NeuroForge orchestrator expects (zone_manager, swarm_factory, identity_layer)
and a runner that drives them with the same formulas as
kernel/neuroforge.py, so the API can be exercised end-to-end. Remove once the
real kernel exposes those components.
"""

import os
import sys
from dataclasses import dataclass, field
from typing import Any, Mapping

DEFAULT_NODES = 1000
DEFAULT_INITIAL_COHERENCE = 0.95
PROTEIN_TARGET = {
    "target_protein": "alpha-synuclein",
    "expected_benefit_years": 6.4,
    "protocol_id": "NE-017",
}


class MockZoneManager:
    def get_manifest(self, zone_id: str) -> dict[str, Any]:
        return {
            "zone_id": zone_id,
            "zone_type": "Zone_Neuro",
            "rules": {"min_nodes": 1, "coherence_range": [0.0, 1.0]},
        }


class ChainAnchorError(RuntimeError):
    """The SaMD anchor was not recorded on OmniChain. Never reported as success."""


def _load_kernel_orchestrator():
    """Imports the EpistemicOS orchestrator; anchoring logic lives only in the kernel."""
    kernel_path = os.getenv("EPISTEMICOS_KERNEL_PATH", "").strip()
    if kernel_path and kernel_path not in sys.path:
        sys.path.insert(0, kernel_path)
    try:
        from kernel.neuroforge import NeuroForgeOrchestrator, SamdAnchorError
    except ImportError as exc:
        raise ChainAnchorError(
            "EpistemicOS kernel not importable; set EPISTEMICOS_KERNEL_PATH to a checkout"
        ) from exc
    return NeuroForgeOrchestrator, SamdAnchorError


@dataclass
class MockSwarm:
    nodes: int
    initial_coherence: float


class MockSwarmFactory:
    def spawn_from_manifest(
        self,
        zone_id: str,
        count: int = DEFAULT_NODES,
        initial_coherence: float = DEFAULT_INITIAL_COHERENCE,
        manifest: Mapping[str, Any] | None = None,
    ) -> MockSwarm:
        return MockSwarm(nodes=count, initial_coherence=initial_coherence)


@dataclass
class MockTwin:
    patient_id: str
    swarm_coherence: float
    risk_profile: dict[str, Any] = field(default_factory=dict)


class MockIdentityLayer:
    def __init__(self) -> None:
        self._twins: dict[str, MockTwin] = {}

    def register_twin(self, patient_id: str, swarm: MockSwarm) -> MockTwin:
        twin = MockTwin(patient_id=patient_id, swarm_coherence=swarm.initial_coherence)
        self._twins[patient_id] = twin
        return twin

    def get_twin(self, patient_id: str) -> MockTwin | None:
        return self._twins.get(patient_id)


class MockNeuroKernel:
    def __init__(self) -> None:
        self.zone_manager = MockZoneManager()
        self.swarm_factory = MockSwarmFactory()
        self.identity_layer = MockIdentityLayer()


def forecast_decline(current_coherence: float, years: int) -> list[float]:
    return [max(0.0, current_coherence - (0.05 * y)) for y in range(1, years + 1)]


class MockNeuroRunner:
    """Implements the NeuroForgeRunner protocol on top of MockNeuroKernel."""

    def __init__(self, kernel: MockNeuroKernel) -> None:
        self.kernel = kernel

    async def ingest_scan(self, patient_id: str, mri_data: Mapping[str, Any], zone_id: str) -> dict[str, Any]:
        manifest = self.kernel.zone_manager.get_manifest(zone_id)
        swarm = self.kernel.swarm_factory.spawn_from_manifest(
            zone_id=zone_id,
            manifest=manifest,
            count=DEFAULT_NODES,
            initial_coherence=DEFAULT_INITIAL_COHERENCE,
        )
        self.kernel.identity_layer.register_twin(patient_id, swarm)
        return {"status": "ingested", "twin_id": patient_id, "nodes": swarm.nodes}

    async def simulate_decline(self, patient_id: str, years: int) -> dict[str, Any]:
        twin = self._get_twin(patient_id)
        coherence = forecast_decline(twin.swarm_coherence, years)
        return {
            "patient_id": patient_id,
            "years_projected": years,
            "swarm_coherence": coherence,
            "risk_breakdown": {
                "memory_loop_integrity": max(0.0, 0.88 - (0.05 * years)),
                "attention_system_drift": max(0.0, 0.72 - (0.03 * years)),
                "self_continuity_fragmentation": min(1.0, 0.58 + (0.04 * years)),
            },
            "resilience_index": sum(coherence) / len(coherence),
        }

    async def sync_to_chain(self, patient_id: str) -> dict[str, Any]:
        orchestrator_cls, anchor_error = _load_kernel_orchestrator()
        try:
            return await orchestrator_cls(kernel=self.kernel).sync_to_chain(patient_id)
        except anchor_error as exc:
            raise ChainAnchorError(str(exc)) from exc

    async def plan_intervention(self, patient_id: str) -> dict[str, Any]:
        self._get_twin(patient_id)
        return dict(PROTEIN_TARGET)

    def _get_twin(self, patient_id: str) -> MockTwin:
        twin = self.kernel.identity_layer.get_twin(patient_id)
        if twin is None:
            raise LookupError(f"No NeuroForge twin for patient '{patient_id}'")
        return twin
