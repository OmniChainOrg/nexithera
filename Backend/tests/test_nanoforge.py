from fastapi.testclient import TestClient

from app.api import nanoforge
from app.main import app


class _ApprovingRunner:
    def __init__(self, designs):
        self.designs = designs
        self.calls = []

    async def run_simulation(self, target_shape, params):
        self.calls.append((target_shape, dict(params)))
        return self.designs


DESIGN = {
    "sequence": "ATGC-GENERATED-0-FOR-sphere",
    "posterior_probability": 0.97,
    "gibbs_energy": -15.2,
}


def _client_with(runner):
    nanoforge.set_nanoforge_runner(runner)
    return TestClient(app)


def teardown_function():
    nanoforge.set_nanoforge_runner(None)


def test_simulate_returns_success_with_posterior_and_gibbs_energy():
    runner = _ApprovingRunner([DESIGN])
    client = _client_with(runner)

    resp = client.post("/api/v1/nanoforge/simulate", json={"target_shape": "sphere", "strand_length": 32})

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "SUCCESS"
    assert body["design"] == DESIGN
    assert runner.calls[0][0] == "sphere"
    assert runner.calls[0][1]["strand_length"] == 32


def test_simulate_reports_failure_when_no_design_passes():
    client = _client_with(_ApprovingRunner([]))

    resp = client.post("/api/v1/nanoforge/simulate", json={"target_shape": "butterfly"})

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "FAILED"
    assert body["design"] is None


def test_simulate_returns_503_when_runner_not_configured():
    nanoforge.set_nanoforge_runner(None)
    client = TestClient(app)

    resp = client.post("/api/v1/nanoforge/simulate", json={"target_shape": "sphere"})

    assert resp.status_code == 503
