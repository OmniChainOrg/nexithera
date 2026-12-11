from fastapi.testclient import TestClient

from app.api import neuroforge
from app.main import app


class _FakeRunner:
    def __init__(self, trajectory=None):
        self.trajectory = trajectory
        self.calls = []

    async def ingest_scan(self, patient_id, mri_data, zone_id):
        self.calls.append(("ingest", patient_id, zone_id))
        return {"status": "ingested", "twin_id": patient_id, "nodes": 1000}

    async def simulate_decline(self, patient_id, years):
        self.calls.append(("simulate", patient_id, years))
        if self.trajectory is None:
            raise LookupError(f"No NeuroForge twin for patient '{patient_id}'")
        return self.trajectory

    async def plan_intervention(self, patient_id):
        self.calls.append(("intervention", patient_id))
        return {"target_protein": "alpha-synuclein", "expected_benefit_years": 6.4, "protocol_id": "NE-017"}


def _trajectory(years):
    return {
        "patient_id": "patient-001",
        "years_projected": years,
        "swarm_coherence": [0.9 - 0.05 * y for y in range(1, years + 1)],
        "risk_breakdown": {
            "memory_loop_integrity": 0.88 - 0.05 * years,
            "attention_system_drift": 0.72 - 0.03 * years,
            "self_continuity_fragmentation": 0.58 + 0.04 * years,
        },
        "resilience_index": 0.7,
    }


def _client_with(runner):
    neuroforge.set_neuroforge_runner(runner)
    return TestClient(app)


def teardown_function():
    neuroforge.set_neuroforge_runner(None)


def test_ingest_returns_ingested_status_and_passes_zone():
    runner = _FakeRunner()
    client = _client_with(runner)

    resp = client.post(
        "/api/v1/neuroforge/ingest",
        json={"patient_id": "patient-001", "mri_data": {}},
    )

    assert resp.status_code == 200
    assert resp.json()["status"] == "ingested"
    assert runner.calls == [("ingest", "patient-001", "zone_alzheimers_baseline")]


def test_simulate_returns_five_year_trajectory():
    client = _client_with(_FakeRunner(trajectory=_trajectory(5)))

    resp = client.post("/api/v1/neuroforge/simulate", json={"patient_id": "patient-001", "years": 5})

    assert resp.status_code == 200
    body = resp.json()
    assert len(body["swarm_coherence"]) == 5
    assert body["risk_breakdown"]["memory_loop_integrity"] < 0.88


def test_simulate_unknown_patient_returns_404():
    client = _client_with(_FakeRunner(trajectory=None))

    resp = client.post("/api/v1/neuroforge/simulate", json={"patient_id": "missing", "years": 5})

    assert resp.status_code == 404


def test_simulate_rejects_horizon_out_of_range():
    client = _client_with(_FakeRunner(trajectory=_trajectory(5)))

    resp = client.post("/api/v1/neuroforge/simulate", json={"patient_id": "patient-001", "years": 0})

    assert resp.status_code == 422


def test_intervention_targets_alpha_synuclein():
    client = _client_with(_FakeRunner())

    resp = client.get("/api/v1/neuroforge/intervention/patient-001")

    assert resp.status_code == 200
    assert resp.json()["target_protein"] == "alpha-synuclein"


def test_endpoints_return_503_when_runner_not_configured():
    neuroforge.set_neuroforge_runner(None)
    client = TestClient(app)

    resp = client.get("/api/v1/neuroforge/intervention/patient-001")

    assert resp.status_code == 503


def test_mock_runner_end_to_end_clamps_coherence_at_zero():
    import asyncio

    from app.kernel_adapter import MockNeuroKernel, MockNeuroRunner

    runner = MockNeuroRunner(MockNeuroKernel())
    asyncio.run(runner.ingest_scan("patient-001", {}, "zone_alzheimers_baseline"))
    trajectory = asyncio.run(runner.simulate_decline("patient-001", years=30))

    assert len(trajectory["swarm_coherence"]) == 30
    assert min(trajectory["swarm_coherence"]) == 0.0
