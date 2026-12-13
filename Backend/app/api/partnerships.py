"""Authenticated dashboard APIs for public Partnerships inquiries."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field

from ..core.database import db
from .provisioning import get_user_from_auth

router = APIRouter(prefix="/dashboard/program/partnerships", tags=["partnerships"])


class PartnershipStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(new|reviewed|archived)$")


@router.get("")
async def list_partnership_inquiries(
    status: Optional[str] = Query(None, pattern="^(new|reviewed|archived)$"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    _user_email: str = Depends(get_user_from_auth),
):
    """List inquiries for authenticated dashboard users, newest first."""
    pool = await db.get_pool()
    async with pool.acquire() as conn:
        if status:
            rows = await conn.fetch(
                """SELECT id, first_name, last_name, email, organization, role,
                          kind, objective, application, request_type, message,
                          raw_payload, metadata, status, submitted_at, updated_at
                     FROM partnership_inquiries
                    WHERE status = $1
                    ORDER BY submitted_at DESC
                    LIMIT $2 OFFSET $3""",
                status,
                limit,
                offset,
            )
        else:
            rows = await conn.fetch(
                """SELECT id, first_name, last_name, email, organization, role,
                          kind, objective, application, request_type, message,
                          raw_payload, metadata, status, submitted_at, updated_at
                     FROM partnership_inquiries
                    ORDER BY submitted_at DESC
                    LIMIT $1 OFFSET $2""",
                limit,
                offset,
            )
    return [dict(row) for row in rows]


@router.patch("/{inquiry_id}")
async def update_partnership_inquiry(
    inquiry_id: UUID,
    payload: PartnershipStatusUpdate,
    _user_email: str = Depends(get_user_from_auth),
):
    """Update workflow status for an inquiry from the dashboard."""
    pool = await db.get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """UPDATE partnership_inquiries
                  SET status = $2, updated_at = NOW()
                WHERE id = $1
            RETURNING id, status, updated_at""",
            inquiry_id,
            payload.status,
        )
    if not row:
        raise HTTPException(status_code=404, detail="Partnership inquiry not found")
    return dict(row)


@router.delete("/{inquiry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_partnership_inquiry(
    inquiry_id: UUID,
    _user_email: str = Depends(get_user_from_auth),
):
    """Permanently remove one inquiry from the dashboard database."""
    pool = await db.get_pool()
    async with pool.acquire() as conn:
        result = await conn.execute(
            "DELETE FROM partnership_inquiries WHERE id = $1",
            inquiry_id,
        )
    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Partnership inquiry not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_partnership_inquiries(
    _user_email: str = Depends(get_user_from_auth),
):
    """Permanently remove all inquiries, including test submissions."""
    pool = await db.get_pool()
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM partnership_inquiries")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
