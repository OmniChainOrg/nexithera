"""Wires the EpistemicOS NanoForge orchestrator into the API at startup.

The kernel is imported in-process from the EpistemicOS checkout named by
EPISTEMICOS_KERNEL_PATH. If it cannot be imported, the error is logged and the
NanoForge endpoint keeps returning 503 instead of taking the whole API down.
"""

import logging
import os
import sys
from types import SimpleNamespace

from app.api import nanoforge, neuroforge
from app.kernel_adapter import MockNeuroKernel, MockNeuroRunner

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


def bootstrap_neuroforge() -> bool:
    """Register the NeuroForge runner.

    Without EPISTEMICOS_KERNEL_PATH, the in-process mock kernel is used. With it
    set, the real kernel's NeuroForge components are not implemented yet, so the
    endpoint stays disabled (503) rather than wiring a runner that would fail.
    """
    if os.getenv("EPISTEMICOS_KERNEL_PATH", "").strip():
        logger.warning("NeuroForge kernel components not available; endpoint disabled")
        neuroforge.set_neuroforge_runner(None)
        return False

    neuroforge.set_neuroforge_runner(MockNeuroRunner(MockNeuroKernel()))
    logger.info("NeuroForge mock kernel registered")
    return True
