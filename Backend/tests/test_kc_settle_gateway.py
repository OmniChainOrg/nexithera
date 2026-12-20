"""KC-Settle gateway: identity, deny-by-default ACL, ownership, forwarding, and non-claims."""
from __future__ import annotations

import json

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import kc_settle
from app.core.config import settings

NON_CLAIMS = kc_settle.NON_CLAIMS
ACL = {
    "inst-1": ["read", "submit", "policy_admin"],
    "inst-2": ["read"],
    "ops": ["audit"],
}


def upstream_handler(seen: list):
    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        path = request.url.path
        if path == "/v1/kc-settle/legs/intent":
            return httpx.Response(202, json={"leg_id": "leg-1", "institution_id": "inst-1", "state": "ELIGIBLE_WINDOW"})
        if path == "/v1/kc-settle/legs/leg-mine/state":
            return httpx.Response(200, json={"leg_id": "leg-mine", "institution_id": "inst-1", "state": "ELIGIBLE_WINDOW"})
        if path == "/v1/kc-settle/legs/leg-other/state":
            return httpx.Response(200, json={"leg_id": "leg-other", "institution_id": "inst-2", "state": "FINALIZED"})
        if path == "/v1/kc-settle/legs/nope/state":
            return httpx.Response(404, json={"detail": {"error": "unknown leg nope"}})
        if path == "/v1/kc-settle/epochs/4030/audit":
            return httpx.Response(200, json={"epoch_id": 4030, "leaves": []})
        return httpx.Response(200, json={"ok": True})

    return handler


@pytest.fixture
def seen():
    return []


@pytest.fixture
def client(monkeypatch, seen):
    monkeypatch.setattr(settings, "KC_SETTLE_TRUST_PROXY_HEADERS", True)
    monkeypatch.setattr(settings, "KC_SETTLE_ACL", json.dumps(ACL))
    monkeypatch.setattr(settings, "KC_SETTLE_SERVICE_TOKEN", "svc-token")
    monkeypatch.setattr(settings, "EPISTEMICOS_URL", "http://upstream")
    app = FastAPI()
    app.include_router(kc_settle.router)
    transport = httpx.MockTransport(upstream_handler(seen))
    app.dependency_overrides[kc_settle.get_upstream_transport] = lambda: transport
    return TestClient(app)


def as_institution(name: str) -> dict[str, str]:
    return {"X-Client-Cert-Verify": "SUCCESS", "X-Client-Cert-Institution": name}


def intent_body(institution: str) -> dict:
    return {"institution_id": institution, "leg": {"leg_id": "leg-1"}, "reserve_available_minor_units": 500}


def test_untrusted_proxy_headers_are_rejected(client, monkeypatch):
    monkeypatch.setattr(settings, "KC_SETTLE_TRUST_PROXY_HEADERS", False)
    r = client.get("/v1/kc-settle/legs/leg-mine/state", headers=as_institution("inst-1"))
    assert r.status_code == 401


def test_unverified_client_certificate_is_rejected(client):
    r = client.get("/v1/kc-settle/legs/leg-mine/state",
                   headers={"X-Client-Cert-Verify": "FAILED", "X-Client-Cert-Institution": "inst-1"})
    assert r.status_code == 401


def test_unenrolled_institution_is_denied(client):
    r = client.get("/v1/kc-settle/legs/leg-mine/state", headers=as_institution("inst-9"))
    assert r.status_code == 403


def test_read_only_institution_cannot_submit_intents(client, seen):
    r = client.post("/v1/kc-settle/legs/intent", json=intent_body("inst-2"), headers=as_institution("inst-2"))
    assert r.status_code == 403
    assert seen == []


def test_body_institution_must_match_authenticated_caller(client, seen):
    r = client.post("/v1/kc-settle/legs/intent", json=intent_body("inst-2"), headers=as_institution("inst-1"))
    assert r.status_code == 403
    assert seen == []


def test_happy_path_forwards_with_service_token_and_verbatim_non_claims(client, seen):
    r = client.post("/v1/kc-settle/legs/intent", json=intent_body("inst-1"), headers=as_institution("inst-1"))
    assert r.status_code == 202
    assert r.json()["non_claims"] == NON_CLAIMS
    assert seen[0].headers["X-KC-Service-Token"] == "svc-token"


def test_other_institutions_leg_is_reported_as_not_found(client):
    own = client.get("/v1/kc-settle/legs/leg-mine/state", headers=as_institution("inst-1"))
    other = client.get("/v1/kc-settle/legs/leg-other/state", headers=as_institution("inst-1"))
    assert own.status_code == 200
    assert other.status_code == 404
    assert "leg-other" in other.json()["detail"]["error"]
    assert other.json()["detail"]["non_claims"] == NON_CLAIMS


def test_audit_requires_audit_scope(client):
    assert client.get("/v1/kc-settle/epochs/4030/audit", headers=as_institution("inst-1")).status_code == 403
    assert client.get("/v1/kc-settle/epochs/4030/audit", headers=as_institution("ops")).status_code == 200


def test_upstream_error_detail_is_stamped_with_non_claims(client):
    r = client.get("/v1/kc-settle/legs/nope/state", headers=as_institution("inst-1"))
    assert r.status_code == 404
    assert r.json()["detail"]["non_claims"] == NON_CLAIMS


def test_upstream_unreachable_returns_502_with_non_claims(client, monkeypatch):
    def boom(request):
        raise httpx.ConnectError("refused", request=request)

    app = client.app
    app.dependency_overrides[kc_settle.get_upstream_transport] = lambda: httpx.MockTransport(boom)
    r = client.get("/v1/kc-settle/legs/leg-mine/state", headers=as_institution("inst-1"))
    assert r.status_code == 502
    assert r.json()["non_claims"] == NON_CLAIMS


def test_unknown_scope_in_acl_is_a_configuration_error():
    with pytest.raises(ValueError, match="unknown KC-Settle scopes"):
        kc_settle.load_acl(json.dumps({"inst-1": ["read", "root"]}))
