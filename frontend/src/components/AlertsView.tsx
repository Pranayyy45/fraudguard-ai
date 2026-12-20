import React, { useMemo, useState } from "react";

export type AlertStatus =
  | "Open"
  | "Investigating"
  | "Confirmed Fraud"
  | "False Positive";

interface AlertsViewProps {
  alerts: any[];
}

const STATUS_KEY = "fraudguard_alert_statuses";

function loadStatuses(): Record<string, AlertStatus> {
  try {
    const raw = localStorage.getItem(STATUS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const AlertsView: React.FC<AlertsViewProps> = ({ alerts }) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | AlertStatus>("All");
  const [statuses, setStatuses] = useState<Record<string, AlertStatus>>(
    loadStatuses()
  );

  // Give each alert a stable ID fallback
  const getAlertId = (alert: any, index: number) =>
    String(alert.id ?? alert.transaction_id ?? `alert-${index}`);

  // Update & persist alert status
  const handleStatusChange = (id: string, newStatus: AlertStatus) => {
    const updated = { ...statuses, [id]: newStatus };
    setStatuses(updated);
    localStorage.setItem(STATUS_KEY, JSON.stringify(updated));
  };

  // Filtered list based on search & status pill
  const filteredAlerts = useMemo(() => {
    return alerts
      .map((alert, idx) => {
        const id = getAlertId(alert, idx);
        return {
          ...alert,
          _id: id,
          _status: statuses[id] || "Open",
        };
      })
      .filter((alert) => {
        const matchesStatus =
          statusFilter === "All" || alert._status === statusFilter;
        const matchesSearch =
          !search.trim() ||
          JSON.stringify(alert).toLowerCase().includes(search.toLowerCase());
        return matchesStatus && matchesSearch;
      });
  }, [alerts, search, statusFilter, statuses]);

  // Download filtered alerts as CSV
  const handleExportCSV = () => {
    if (filteredAlerts.length === 0) return;

    const headers = ["Alert ID", "Status", "Probability", "Amount", "Timestamp"];
    const rows = filteredAlerts.map((a) => [
      a._id,
      a._status,
      a.fraud_probability ?? a.probability ?? a.risk_score ?? "N/A",
      a.amount ?? a.Amount ?? "N/A",
      a.created_at ?? a.timestamp ?? "N/A",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fraudguard-alerts-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const statusBadgeStyle: Record<AlertStatus, string> = {
    Open: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    Investigating:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    "Confirmed Fraud":
      "bg-rose-200 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
    "False Positive":
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  };

  const filterOptions: ("All" | AlertStatus)[] = [
    "All",
    "Open",
    "Investigating",
    "Confirmed Fraud",
    "False Positive",
  ];

  return (
    <div className="space-y-4">
      {/* Top Controls: Search + Export CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search alerts by ID, amount, score..."
          className="w-full sm:max-w-sm rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />

        <button
          onClick={handleExportCSV}
          disabled={filteredAlerts.length === 0}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50"
        >
          ⬇️ Export CSV ({filteredAlerts.length})
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((option) => (
          <button
            key={option}
            onClick={() => setStatusFilter(option)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              statusFilter === option
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800"
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {/* Alerts Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {filteredAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching alerts found.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Alert ID</th>
                <th className="px-4 py-3">Risk Score</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Update Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredAlerts.map((alert) => {
                const prob =
                  alert.fraud_probability ??
                  alert.probability ??
                  alert.risk_score;
                const displayProb =
                  typeof prob === "number"
                    ? `${(prob <= 1 ? prob * 100 : prob).toFixed(1)}%`
                    : prob ?? "N/A";

                return (
                  <tr
                    key={alert._id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="px-4 py-3 font-mono text-xs">{alert._id}</td>
                    <td className="px-4 py-3 font-semibold text-red-600 dark:text-red-400">
                      {displayProb}
                    </td>
                    <td className="px-4 py-3">
                      {alert.amount ?? alert.Amount ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                          statusBadgeStyle[alert._status as AlertStatus]
                        }`}
                      >
                        {alert._status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={alert._status}
                        onChange={(e) =>
                          handleStatusChange(
                            alert._id,
                            e.target.value as AlertStatus
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="Open">Open</option>
                        <option value="Investigating">Investigating</option>
                        <option value="Confirmed Fraud">Confirmed Fraud</option>
                        <option value="False Positive">False Positive</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};