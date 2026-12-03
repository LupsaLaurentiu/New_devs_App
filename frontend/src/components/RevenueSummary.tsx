import React, { useEffect, useState } from "react";
import { SecureAPI, type DashboardRevenue } from "../lib/secureApi";

interface RevenueSummaryProps {
  propertyId: string;
  year?: number;
  month?: number;
}

export function RevenueSummary({ propertyId, year, month }: RevenueSummaryProps) {
  const [data, setData] = useState<DashboardRevenue | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    SecureAPI.getDashboardSummary(propertyId, { year, month }).then(
      (result) => {
        if (active) setData(result);
      },
      () => {
        if (active) setError(true);
      }
    );
    return () => { active = false; };
  }, [propertyId, year, month]);

  if (error) return <p role="alert">Failed to load revenue data.</p>;
  if (!data) return <p role="status">Loading revenue…</p>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Total Revenue</h3>
      {data.total_revenue !== null ? (
        <p className="text-3xl font-bold text-gray-900 tracking-tight">
          {data.currency} {data.total_revenue}
        </p>
      ) : (
        <ul className="text-3xl font-bold text-gray-900 tracking-tight">
          {data.totals_by_currency.map(({ currency, total_revenue }) => (
            <li key={currency}>{currency} {total_revenue}</li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm text-gray-700">Reservations: {data.reservations_count}</p>
    </div>
  );
}
