"""KC-Settle gateway: institutional entry point that proxies to EpistemicOS /v1/kc-settle.

Identity comes from the TLS-terminating reverse proxy, which verifies the client
certificate and forwards `X-Client-Cert-Verify` and `X-Client-Cert-Institution`.
The proxy MUST strip these headers from inbound requests. Trust is disabled unless
KC_SETTLE_TRUST_PROXY_HEADERS=true. Access is deny-by-default via KC_SETTLE_ACL.
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any, Optional

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import JSONResponse

from app.core.config import settings

NON_CLAIMS = (
    "KC-Settle\u2122 Non-Claims. KC-Settle\u2122 modulates temporal eligibility of settlement "
    "workflows. It does not authorize, clear, or guarantee settlement. It does not hold custody, "
    "operate a clearinghouse, or set reserve policy for regulated financial instruments. Finality "
    "and solvency remain with the licensed institution and its White Matter stack. KC-Settle\u2122 "
    "does not predict market outcomes or provide investment advice. Its outputs are scheduling and "
    "audit artifacts only."
)

KNOWN_SCOPES = frozenset({"read", "submit", "policy_admin", "audit"})
UPSTREAM_PREFIX = "/v1/kc-settle"
UPSTREAM_TIMEOUT_SECONDS = 30.0

router = APIRouter(prefix=UPSTREAM_PREFIX, tags=["kc-settle"])


@dataclass(frozen=True)
class Caller:
    institution_id: str
    scopes: frozenset[str]


def load_acl(raw: str) -> dict[str, frozenset[str]]:
    """Parse KC_SETTLE_ACL. Unknown scopes are a configuration error, not ignored."""
    data = json.loads(raw or "{}")
    acl: dict[str, frozenset[str]] = {}
    for institution, scopes in data.items():
        unknown = set(scopes) - KNOWN_SCOPES
        if unknown:
            raise ValueError(f"unknown KC-Settle scopes for {institution}: {sorted(unknown)}")
        acl[institution] = frozenset(scopes)
    return acl


def get_caller(
    cert_verify: Optional[str] = Header(default=None, alias="X-Client-Cert-Verify"),
    cert_institution: Optional[str] = Header(default=None, alias="X-Client-Cert-Institution"),
) -> Caller:
    if not settings.KC_SETTLE_TRUST_PROXY_HEADERS:
        raise _error(401, "proxy identity headers are not trusted in this deployment")
    if cert_verify != "SUCCESS" or not cert_institution:
        raise _error(401, "client certificate not verified")
    scopes = load_acl(settings.KC_SETTLE_ACL).get(cert_institution)
    if scopes is None:
        raise _error(403, "institution is not enrolled for KC-Settle")
    return Caller(institution_id=cert_institution, scopes=scopes)


def require_scope(scope: str):
    def dependency(caller: Caller = Depends(get_caller)) -> Caller:
        if scope not in caller.scopes:
            raise _error(403, f"missing scope '{scope}'")
        return caller

    return dependency


def get_upstream_transport() -> Optional[httpx.AsyncBaseTransport]:
    """Overridable in tests. None uses the default network transport."""
    return None


def _error(status: int, message: str) -> HTTPException:
    return HTTPException(status_code=status, detail={"error": message, "non_claims": NON_CLAIMS})


def _stamp(payload: Any) -> Any:
    """Force the verbatim non-claims into every response body, including upstream errors."""
    if isinstance(payload, dict):
        payload["non_claims"] = NON_CLAIMS
        if isinstance(payload.get("detail"), dict):
            payload["detail"]["non_claims"] = NON_CLAIMS
    return payload


async def _forward(
    method: str,
    path: str,
    transport: Optional[httpx.AsyncBaseTransport],
    json_body: Optional[dict[str, Any]] = None,
) -> JSONResponse:
    headers = {"X-KC-Service-Token": settings.KC_SETTLE_SERVICE_TOKEN}
    try:
        async with httpx.AsyncClient(
            base_url=settings.EPISTEMICOS_URL,
            timeout=UPSTREAM_TIMEOUT_SECONDS,
            transport=transport,
        ) as client:
            upstream = await client.request(method, f"{UPSTREAM_PREFIX}{path}", json=json_body, headers=headers)
    except httpx.HTTPError:
        return JSONResponse(
            status_code=502,
            content={"error": "KC-Settle upstream unavailable", "non_claims": NON_CLAIMS},
        )
    try:
        payload = upstream.json()
    except ValueError:
        payload = {"error": "invalid upstream response"}
    return JSONResponse(status_code=upstream.status_code, content=_stamp(payload))


def _require_same_institution(body_institution: Any, caller: Caller) -> None:
    if body_institution != caller.institution_id:
        raise _error(403, "institution_id does not match the authenticated institution")


@router.post("/policies/register")
async def register_policy(
    body: dict[str, Any],
    caller: Caller = Depends(require_scope("policy_admin")),
    transport: Optional[httpx.AsyncBaseTransport] = Depends(get_upstream_transport),
) -> JSONResponse:
    _require_same_institution(body.get("institution_id"), caller)
    return await _forward("POST", "/policies/register", transport, body)


@router.get("/policies/{institution}")
async def get_policy(
    institution: str,
    epoch: int,
    caller: Caller = Depends(require_scope("read")),
    transport: Optional[httpx.AsyncBaseTransport] = Depends(get_upstream_transport),
) -> JSONResponse:
    _require_same_institution(institution, caller)
    return await _forward("GET", f"/policies/{institution}?epoch={epoch}", transport)


@router.post("/epochs/{epoch}/preview")
async def preview_epoch(
    epoch: int,
    body: dict[str, Any],
    caller: Caller = Depends(require_scope("submit")),
    transport: Optional[httpx.AsyncBaseTransport] = Depends(get_upstream_transport),
) -> JSONResponse:
    _require_same_institution(body.get("institution_id"), caller)
    return await _forward("POST", f"/epochs/{epoch}/preview", transport, body)


@router.post("/legs/intent")
async def submit_intent(
    body: dict[str, Any],
    caller: Caller = Depends(require_scope("submit")),
    transport: Optional[httpx.AsyncBaseTransport] = Depends(get_upstream_transport),
) -> JSONResponse:
    _require_same_institution(body.get("institution_id"), caller)
    return await _forward("POST", "/legs/intent", transport, body)


@router.get("/legs/{leg_id}/state")
async def leg_state(
    leg_id: str,
    caller: Caller = Depends(require_scope("read")),
    transport: Optional[httpx.AsyncBaseTransport] = Depends(get_upstream_transport),
) -> JSONResponse:
    response = await _forward("GET", f"/legs/{leg_id}/state", transport)
    # Ownership is enforced here: another institution's leg is reported as not found.
    if response.status_code == 200:
        owner = json.loads(response.body).get("institution_id")
        if owner != caller.institution_id:
            raise _error(404, f"unknown leg {leg_id}")
    return response


@router.get("/epochs/{epoch}/audit")
async def epoch_audit(
    epoch: int,
    caller: Caller = Depends(require_scope("audit")),
    transport: Optional[httpx.AsyncBaseTransport] = Depends(get_upstream_transport),
) -> JSONResponse:
    # Audit leaves are not yet filtered per institution upstream; restricted to the 'audit' scope.
    return await _forward("GET", f"/epochs/{epoch}/audit", transport)
