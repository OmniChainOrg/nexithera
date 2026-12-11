"""Hash-only SaMD anchoring for OmniChain (Backend copy of kernel/samd_anchor.py).

The kernel package is not importable from the Backend, so this module mirrors
EpistemicOS's `kernel/samd_anchor.py`. Keep the two in sync; both must produce
encodings that match `crates/state-machine/src/samd_record.rs` and `assets.rs`.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import struct
import time
import uuid
from typing import Any, Mapping

import requests
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

SAMD_RECORD_DOMAIN = b"omnichain:samd-record:v1"
DATA_TX_DOMAIN = b"omnichain:data-tx:v1"
SAMD_ANCHOR_ACTION_TAG = 4
REQUEST_TIMEOUT_SECONDS = 10
DEFAULT_OMNICHAIN_RPC_URL = "http://127.0.0.1:8080"


class SamdAnchorError(RuntimeError):
    """Anchoring could not be completed; surfaced to the caller as a failure, never as success."""


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def canonical_json(obj: Any) -> str:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"))


def hash_patient_id(patient_id: str) -> str:
    return sha256_hex(patient_id.encode("utf-8"))


def hash_trajectory(trajectory: Mapping[str, Any]) -> str:
    return sha256_hex(canonical_json(trajectory).encode("utf-8"))


def _put(buf: bytearray, data: bytes) -> None:
    buf += struct.pack("<I", len(data))
    buf += data


def record_canonical_bytes(record: Mapping[str, Any]) -> bytes:
    buf = bytearray(SAMD_RECORD_DOMAIN)
    for field in (record["record_id"], record["patient_hash"], record["twin_state_hash"]):
        _put(buf, field.encode("utf-8"))
    buf += struct.pack("<Q", record["timestamp"])
    return bytes(buf)


def data_tx_signing_message(tx: Mapping[str, Any]) -> bytes:
    """Matches `DataTransaction::signing_message` for a SaMDAnchor with no optional fields."""
    buf = bytearray(DATA_TX_DOMAIN)
    _put(buf, tx["tx_id"].encode("utf-8"))
    _put(buf, tx["sender"].encode("utf-8"))
    # asset_id, data_hash, metadata and recipient are absent: one 0 byte each.
    buf += b"\x00\x00\x00\x00"
    record = tx["action"]["SaMDAnchor"]["record"]
    buf.append(SAMD_ANCHOR_ACTION_TAG)
    _put(buf, record_canonical_bytes(record))
    _put(buf, record["guardian_signature"].encode("utf-8"))
    return bytes(buf)


def build_signed_anchor_tx(
    *,
    sender: str,
    signing_key_hex: str,
    patient_id: str,
    trajectory: Mapping[str, Any],
    timestamp: int | None = None,
) -> dict[str, Any]:
    key = Ed25519PrivateKey.from_private_bytes(bytes.fromhex(signing_key_hex))
    record: dict[str, Any] = {
        "record_id": f"samd-{uuid.uuid4()}",
        "patient_hash": hash_patient_id(patient_id),
        "twin_state_hash": hash_trajectory(trajectory),
        "timestamp": int(time.time()) if timestamp is None else timestamp,
        "guardian_signature": "",
    }
    record["guardian_signature"] = key.sign(record_canonical_bytes(record)).hex()
    tx: dict[str, Any] = {
        "tx_id": f"tx-{uuid.uuid4()}",
        "sender": sender,
        "asset_id": None,
        "data_hash": None,
        "metadata": None,
        "recipient": None,
        "signature": [],
        "buyer_signature": [],
        "action": {"SaMDAnchor": {"record": record}},
    }
    tx["signature"] = list(key.sign(data_tx_signing_message(tx)))
    return tx


def submit_anchor(rpc_url: str, tx: Mapping[str, Any]) -> int:
    """POSTs the signed transaction and returns the HTTP status. Raises on any non-2xx."""
    url = f"{rpc_url.rstrip('/')}/api/v1/samd/mint"
    try:
        response = requests.post(url, json=tx, timeout=REQUEST_TIMEOUT_SECONDS)
    except requests.RequestException as exc:
        raise SamdAnchorError(f"OmniChain RPC unreachable: {exc}") from exc
    if not 200 <= response.status_code < 300:
        raise SamdAnchorError(f"OmniChain rejected the SaMD anchor (HTTP {response.status_code})")
    return response.status_code


async def anchor_trajectory(patient_id: str, trajectory: Mapping[str, Any]) -> dict[str, Any]:
    """Anchors hashes of the patient ID and trajectory on OmniChain. Reads OMNICHAIN_* env vars."""
    sender = os.getenv("OMNICHAIN_SAMD_SENDER", "").strip()
    signing_key = os.getenv("OMNICHAIN_SAMD_SIGNING_KEY", "").strip()
    if not sender or not signing_key:
        raise SamdAnchorError("OMNICHAIN_SAMD_SENDER and OMNICHAIN_SAMD_SIGNING_KEY must be set")
    rpc_url = os.getenv("OMNICHAIN_RPC_URL", DEFAULT_OMNICHAIN_RPC_URL).strip()

    tx = build_signed_anchor_tx(
        sender=sender,
        signing_key_hex=signing_key,
        patient_id=patient_id,
        trajectory=trajectory,
    )
    await asyncio.to_thread(submit_anchor, rpc_url, tx)
    record = tx["action"]["SaMDAnchor"]["record"]
    return {
        "status": "submitted",
        "tx_id": tx["tx_id"],
        "record_id": record["record_id"],
        "patient_hash": record["patient_hash"],
        "twin_state_hash": record["twin_state_hash"],
    }
