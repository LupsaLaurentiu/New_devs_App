from datetime import datetime
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def list_properties(session: AsyncSession, tenant_id: str) -> list[dict[str, str]]:
    result = await session.execute(text("""
        SELECT id, name
        FROM properties
        WHERE tenant_id = :tenant_id
        ORDER BY name, id
    """), {"tenant_id": tenant_id})
    return [dict(row) for row in result.mappings()]


async def get_property_timezone(
    session: AsyncSession, tenant_id: str, property_id: str
) -> str | None:
    result = await session.execute(text("""
        SELECT timezone
        FROM properties
        WHERE tenant_id = :tenant_id AND id = :property_id
    """), {"tenant_id": tenant_id, "property_id": property_id})
    return result.scalar_one_or_none()


async def calculate_revenue(
    session: AsyncSession,
    tenant_id: str,
    property_id: str,
    property_timezone: str,
    year: int | None,
    month: int | None,
) -> dict[str, Any]:
    params = {"tenant_id": tenant_id, "property_id": property_id}
    date_filter = ""
    if year is not None:
        start_date = datetime(year, month or 1, 1)
        if month is None or month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)

        # Interpret both period boundaries as local midnights in the property's timezone.
        date_filter = """
            AND check_in_date >= timezone(:property_timezone, CAST(:start_date AS timestamp))
            AND check_in_date < timezone(:property_timezone, CAST(:end_date AS timestamp))
        """
        params.update(property_timezone=property_timezone, start_date=start_date, end_date=end_date)

    # Sum sub-cent booking amounts as NUMERIC and round once per reporting currency.
    result = await session.execute(text(f"""
        SELECT COALESCE(currency, 'USD') AS currency,
               ROUND(SUM(total_amount), 2) AS total,
               COUNT(*) AS reservation_count
        FROM reservations
        WHERE tenant_id = :tenant_id AND property_id = :property_id
        {date_filter}
        GROUP BY COALESCE(currency, 'USD')
        ORDER BY currency
    """), params)

    rows = result.all()
    totals = [{"currency": row.currency, "total_revenue": format(row.total, ".2f")} for row in rows]
    single_total = totals[0] if len(totals) == 1 else {}
    if not totals:
        single_total = {"currency": "USD", "total_revenue": "0.00"}

    return {
        "property_id": property_id,
        "total_revenue": single_total.get("total_revenue"),
        "currency": single_total.get("currency"),
        "totals_by_currency": totals,
        "reservations_count": sum(row.reservation_count for row in rows),
    }
