import React from "react";

interface RiskFactor {
  label: string;
  value: string;
  impact: number; // 0 to 100 bar width
  direction: "risk" | "safe";
  note: string;
}

interface RiskExplanationCardProps {
  amount: number;
  time: number;
  v1: number;
  v2: number;
  v3: number;
  v4: number;
  isFlagged: boolean;
  reasons?: string[]; // Optional: real SHAP reasons from backend when available
}

export const RiskExplanationCard: React.FC<RiskExplanationCardProps> = ({
  amount,
  time,
  v1,
  v2,
  v3,
  v4,
  isFlagged,
  reasons,
}) => {
  // Build explainable risk signals (falls back to clean heuristics if backend doesn't return SHAP yet)
  const factors: RiskFactor[] = [
    {
      label: "Transaction Amount",
      value: `$${amount.toFixed(2)}`,
      impact: Math.min(100, Math.round((amount / 2500) * 100)),
      direction: amount >= 1000 ? "risk" : "safe",
      note:
        amount >= 1000
          ? "High-value transaction compared to typical baseline"
          : "Within normal spending range",
    },
    {
      label: "PCA Pattern (V1–V4)",
      value: `V1:${v1.toFixed(1)}, V3:${v3.toFixed(1)}`,
      impact: Math.min(
        100,
        Math.round(((Math.abs(v1) + Math.abs(v2) + Math.abs(v3) + Math.abs(v4)) / 18) * 100)
      ),
      direction: Math.abs(v1) > 2.5 || Math.abs(v3) > 2.5 ? "risk" : "safe",
      note:
        Math.abs(v1) > 2.5 || Math.abs(v3) > 2.5
          ? "Strong deviation in anonymized behavioral components"
          : "Closely matches normal cardholder patterns",
    },
    {
      label: "Transaction Timing",
      value: `${Math.round(time)}s`,
      impact: time > 70000 ? 72 : 28,
      direction: time > 70000 ? "risk" : "safe",
      note:
        time > 70000
          ? "Late-window activity shows slightly elevated anomaly rate"
          : "Normal activity window",
    },
  ];

  const recommendation = isFlagged
    ? "Hold transaction, trigger step-up OTP verification, and log to Fraud Alerts for manual review."
    : "Approve automatically. No manual review required.";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Why Was This Transaction Scored This Way?
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Key contributing signals & recommended decision
          </p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {reasons && reasons.length > 0 ? "SHAP Backend" : "Signal Breakdown"}
        </span>
      </div>

      {/* Real backend SHAP reasons if provided */}
      {reasons && reasons.length > 0 && (
        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
          {reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      )}

      {/* Visual Contribution Bars */}
      <div className="space-y-4">
        {factors.map((f) => (
          <div key={f.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {f.label}{" "}
                <span className="font-mono text-slate-400">({f.value})</span>
              </span>
              <span
                className={`font-semibold ${
                  f.direction === "risk"
                    ? "text-red-600 dark:text-red-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {f.direction === "risk" ? "↑ Raises Risk" : "↓ Normal"}
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  f.direction === "risk" ? "bg-red-500" : "bg-emerald-500"
                }`}
                style={{ width: `${Math.max(8, f.impact)}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {f.note}
            </p>
          </div>
        ))}
      </div>

      {/* Recommended Action */}
      <div
        className={`rounded-xl border p-3.5 text-xs ${
          isFlagged
            ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300"
            : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/20 dark:text-emerald-300"
        }`}
      >
        <span className="font-semibold">Recommended Action: </span>
        {recommendation}
      </div>
    </div>
  );
};