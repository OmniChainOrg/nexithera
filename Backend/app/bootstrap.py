"""Wires the EpistemicOS NanoForge orchestrator into the API at startup.

The kernel is imported in-process from the EpistemicOS checkout named by
EPISTEMICOS_KERNEL_PATH. If it cannot be imported, the error is logged and the
NanoForge endpoint keeps returning 503 instead of taking the whole API down.
"""

import logging
import os
import sys
from types import SimpleNamespace

from app.api import nanoforge

logger = logging.getLogger(__name__)


def bootstrap_nanoforge() -> bool:
    kernel_path = os.getenv("EPISTEMICOS_KERNEL_PATH", "").strip()
    if kernel_path and kernel_path not in sys.path:
        sys.path.insert(0, kernel_path)

    try:
        from kernel.adjudication.defaults import StructuralGuardian
        from kernel.nanoforge import NanoForgeOrchestrator
    except ImportError:
        logger.exception("EpistemicOS kernel not importable; NanoForge endpoint disabled")
        nanoforge.set_nanoforge_runner(None)
        return False

    kernel = SimpleNamespace(guardian=StructuralGuardian())
    nanoforge.set_nanoforge_runner(NanoForgeOrchestrator(kernel=kernel))
    logger.info("NanoForge orchestrator registered")
    return True
