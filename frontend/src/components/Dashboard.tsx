import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext.new";
import { SecureAPI, type DashboardProperty } from "../lib/secureApi";
import { RevenueSummary } from "./RevenueSummary";

const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat(undefined, { month: "long" }).format(new Date(2024, month, 1))
);

function PropertyRevenueDashboard() {
  const [properties, setProperties] = useState<DashboardProperty[] | null>(null);
  const [propertiesError, setPropertiesError] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState("");
  const [period, setPeriod] = useState("all");
  const [yearInput, setYearInput] = useState(() => String(new Date().getFullYear()));
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  useEffect(() => {
    let active = true;
    SecureAPI.getDashboardProperties().then(
      (result) => {
        if (!active) return;
        setProperties(result);
        setSelectedProperty(result[0]?.id ?? "");
      },
      () => {
        if (active) setPropertiesError(true);
      }
    );
    return () => { active = false; };
  }, []);

  const reportYear = period === "all" ? undefined : Number(yearInput);
  const reportMonth = period === "month" ? month : undefined;
  const validYear = reportYear === undefined ||
    (Number.isInteger(reportYear) && reportYear >= 1 && reportYear <= 9998);

  return (
    <div className="p-4 lg:p-6 min-h-full">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 text-gray-900">Property Management Dashboard</h1>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 lg:p-6">
          <h2 className="text-lg lg:text-xl font-medium text-gray-900 mb-4">Revenue Overview</h2>

          {propertiesError && <p role="alert">Failed to load properties.</p>}
          {!properties && !propertiesError && <p role="status">Loading properties…</p>}
          {properties?.length === 0 && <p>No properties are available.</p>}
          {selectedProperty && (
            <>
              <div className="flex flex-wrap gap-4 mb-6 [&_input]:border [&_select]:border [&_input]:rounded-md [&_select]:rounded-md [&_input]:p-2 [&_select]:p-2">
                <label className="flex flex-col gap-1">
                  Property
                  <select value={selectedProperty} onChange={(event) => setSelectedProperty(event.target.value)}>
                    {properties?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  Reporting period
                  <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                    <option value="all">All time</option>
                    <option value="month">Monthly</option>
                    <option value="year">Annual</option>
                  </select>
                </label>
                {period === "month" && (
                  <label className="flex flex-col gap-1">
                    Month
                    <select value={month} onChange={(event) => setMonth(Number(event.target.value))}>
                      {monthNames.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
                    </select>
                  </label>
                )}
                {period !== "all" && (
                  <label className="flex flex-col gap-1">
                    Year
                    <input type="number" min={1} max={9998} value={yearInput}
                      onChange={(event) => setYearInput(event.target.value)} />
                  </label>
                )}
              </div>

              {validYear ? (
                <RevenueSummary
                  key={JSON.stringify([selectedProperty, reportYear, reportMonth])}
                  propertyId={selectedProperty}
                  year={reportYear}
                  month={reportMonth}
                />
              ) : <p role="alert">Enter a year from 1 to 9998.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;
  return <PropertyRevenueDashboard key={JSON.stringify([user.id, user.tenant_id])} />;
}
