from fastapi.testclient import TestClient

from app.main import app


def test_partnership_routes_require_authentication():
    client = TestClient(app)

    assert client.get("/api/v1/dashboard/program/partnerships").status_code == 401
    assert client.patch(
        "/api/v1/dashboard/program/partnerships/00000000-0000-0000-0000-000000000001",
        json={"status": "reviewed"},
    ).status_code == 401
    assert client.delete(
        "/api/v1/dashboard/program/partnerships/00000000-0000-0000-0000-000000000001",
    ).status_code == 401
    assert client.delete("/api/v1/dashboard/program/partnerships").status_code == 401
