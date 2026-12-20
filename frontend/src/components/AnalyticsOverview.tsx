import React from "react";

interface SummaryData {
  total_scanned?: number;
  normal_count?: number;
  suspicious_count?: number;
  model_name?: string;
}

interface AnalyticsOverviewProps {
  summary: SummaryData;
  alerts: any[];
  onViewAlerts: () => void;
}

export const AnalyticsOverview: React.FC<AnalyticsOverviewProps> = ({
  summary,
  alerts,
  onViewAlerts,
}) => {
  const total = summary.total_scanned ?? 0;
  const normal = summary.normal_count ?? 0;
  const suspicious = summary.suspicious_count ?? 0;

  const fraudRate = total > 0 ? (suspicious / total) * 100 : 0;
  const normalRate = total > 0 ? (normal / total) * 100 : 100;

  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Visual Ratio & Risk Health Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Transaction Risk Distribution
            </h3>
            <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
              {total} total
            </span>
          </div>

          {/* Stacked Bar */}
          <div className="h-4 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
            {total > 0 ? (
              <>
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${normalRate}%` }}
                  title={`Normal: ${normalRate.toFixed(1)}%`}
                />
                <div
                  className="bg-red-500 h-full transition-all duration-500"
                  style={{ width: `${fraudRate}%` }}
                  title={`Suspicious: ${fraudRate.toFixed(1)}%`}
                />
              </>
            ) : (
              <div className="w-full h-full bg-slate-200 dark:bg-slate-700" />
            )}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-600 dark:text-slate-300">
                Normal: <strong>{normal}</strong> ({normalRate.toFixed(1)}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="text-slate-600 dark:text-slate-300">
                Suspicious: <strong>{suspicious}</strong> ({fraudRate.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Fraud Rate Gauge Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Detected Fraud Rate
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Percentage of scanned transactions flagged as high risk
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                fraudRate >= 10
                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                  : fraudRate > 0
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
              }`}
            >
              {fraudRate >= 10
                ? "Elevated Risk"
                : fraudRate > 0
                ? "Low Risk"
                : "Clean"}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-bold font-mono text-slate-900 dark:text-white">
              {fraudRate.toFixed(2)}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              via {summary.model_name || "XGBoost"}
            </span>
          </div>
        </div>
      </div>

      {/* Recent High-Risk Alerts Snapshot */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recent Flagged Alerts
          </h3>
          <button
            onClick={onViewAlerts}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            View all ({alerts.length}) →
          </button>
        </div>

        {recentAlerts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No suspicious transactions flagged yet. Run a scan in the Risk Scanner or upload a CSV to see alerts here.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {recentAlerts.map((alert, idx) => {
              const id = String(
                alert.id ?? alert.transaction_id ?? `alert-${idx}`
              );
              const prob =
                alert.fraud_probability ??
                alert.probability ??
                alert.risk_score;
              const displayProb =
                typeof prob === "number"
                  ? `${(prob <= 1 ? prob * 100 : prob).toFixed(1)}%`
                  : prob ?? "N/A";

              return (
                <div
                  key={id}
                  className="py-3 flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-2 w-2 rounded-full bg-red-500 shrink-0" />
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
                      {id}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-slate-600 dark:text-slate-300">
                      ${alert.amount ?? alert.Amount ?? "—"}
                    </span>
                    <span className="font-semibold text-red-600 dark:text-red-400 font-mono text-xs">
                      {displayProb}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};