from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import authenticate_request
from app.core.database_pool import get_db_session
from app.models.auth import AuthenticatedUser
from app.services.cache import get_revenue_summary
from app.services.reservations import get_property_timezone, list_properties

router = APIRouter()


def get_dashboard_tenant(current_user: Annotated[AuthenticatedUser, Depends(authenticate_request)]) -> str:
    if not current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Tenant membership required")
    return current_user.tenant_id


DashboardTenant = Annotated[str, Depends(get_dashboard_tenant)]
DatabaseSession = Annotated[AsyncSession, Depends(get_db_session)]


@router.get("/dashboard/properties")
async def get_dashboard_properties(
    response: Response, tenant_id: DashboardTenant, session: DatabaseSession
) -> list[dict[str, str]]:
    response.headers["Cache-Control"] = "private, no-store"
    return await list_properties(session, tenant_id)


@router.get("/dashboard/summary")
async def get_dashboard_summary(
    response: Response,
    property_id: str,
    tenant_id: DashboardTenant,
    session: DatabaseSession,
    year: Annotated[int | None, Query(ge=1, le=9998)] = None,
    month: Annotated[int | None, Query(ge=1, le=12)] = None,
) -> dict[str, Any]:
    if month is not None and year is None:
        raise HTTPException(status_code=422, detail="Year is required for a monthly summary")

    property_timezone = await get_property_timezone(session, tenant_id, property_id)
    if property_timezone is None:
        raise HTTPException(status_code=404, detail="Property not found")

    response.headers["Cache-Control"] = "private, no-store"
    return await get_revenue_summary(session, tenant_id, property_id, property_timezone, year, month)
