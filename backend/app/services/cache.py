import json
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redis_client import redis_client
from app.services.reservations import calculate_revenue


async def get_revenue_summary(
    session: AsyncSession,
    tenant_id: str,
    property_id: str,
    property_timezone: str,
    year: int | None,
    month: int | None,
) -> dict[str, Any]:
    # The version excludes old shared entries. The encoded tuple preserves field boundaries.
    dimensions = json.dumps([tenant_id, property_id, property_timezone, year, month])
    cache_key = f"revenue:v2:{dimensions}"
    cached = await redis_client.get(cache_key)
    if cached is not None:
        return cached

    result = await calculate_revenue(session, tenant_id, property_id, property_timezone, year, month)
    await redis_client.set(cache_key, result, ttl=300)
    return result
