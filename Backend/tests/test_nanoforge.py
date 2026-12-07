import sys

import pytest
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


def test_bootstrap_registers_real_orchestrator(monkeypatch):
    import os

    from app import bootstrap

    kernel_path = os.getenv("EPISTEMICOS_KERNEL_PATH", "")
    if not kernel_path or not os.path.isdir(kernel_path):
        pytest.skip("EPISTEMICOS_KERNEL_PATH not set to an EpistemicOS checkout")
    monkeypatch.setattr(sys, "path", list(sys.path))

    assert bootstrap.bootstrap_nanoforge() is True
    resp = TestClient(app).post("/api/v1/nanoforge/simulate", json={"target_shape": "sphere"})

    assert resp.status_code == 200
    assert resp.json()["status"] == "SUCCESS"
    assert resp.json()["design"]["gibbs_energy"] < 0


def test_bootstrap_disables_endpoint_when_kernel_missing(monkeypatch):
    from app import bootstrap

    for name in ("kernel", "kernel.adjudication.defaults", "kernel.nanoforge"):
        monkeypatch.setitem(sys.modules, name, None)
    nanoforge.set_nanoforge_runner(_ApprovingRunner([DESIGN]))

    assert bootstrap.bootstrap_nanoforge() is False
    resp = TestClient(app).post("/api/v1/nanoforge/simulate", json={"target_shape": "sphere"})
    assert resp.status_code == 503
