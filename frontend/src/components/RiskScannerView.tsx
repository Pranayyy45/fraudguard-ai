import React, { useState } from "react";
import axios from "axios";
import { RiskExplanationCard } from "./RiskExplanationCard";

interface RiskScannerViewProps {
  apiBaseUrl: string;
  token: string;
  onScanComplete?: () => void;
}

interface ScanResult {
  prediction?: number | string;
  is_fraud?: boolean;
  fraud_probability?: number;
  probability?: number;
  risk_score?: number;
  label?: string;
  reasons?: string[];
}

const NORMAL_PRESET = {
  amount: "42.50",
  time: "3600",
  v1: "-0.52",
  v2: "0.78",
  v3: "1.15",
  v4: "-0.34",
};

const FRAUD_PRESET = {
  amount: "2499.99",
  time: "84200",
  v1: "-4.65",
  v2: "3.92",
  v3: "-5.18",
  v4: "4.40",
};

export const RiskScannerView: React.FC<RiskScannerViewProps> = ({
  apiBaseUrl,
  token,
  onScanComplete,
}) => {
  const [amount, setAmount] = useState("150.00");
  const [time, setTime] = useState("45000");
  const [v1, setV1] = useState("0.0");
  const [v2, setV2] = useState("0.0");
  const [v3, setV3] = useState("0.0");
  const [v4, setV4] = useState("0.0");
  const [threshold, setThreshold] = useState(0.5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);

  const applyPreset = (preset: typeof NORMAL_PRESET) => {
    setAmount(preset.amount);
    setTime(preset.time);
    setV1(preset.v1);
    setV2(preset.v2);
    setV3(preset.v3);
    setV4(preset.v4);
    setError("");
    setResult(null);
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    const payload = {
      Time: parseFloat(time) || 0,
      Amount: parseFloat(amount) || 0,
      V1: parseFloat(v1) || 0,
      V2: parseFloat(v2) || 0,
      V3: parseFloat(v3) || 0,
      V4: parseFloat(v4) || 0,
    };

    try {
      const response = await axios.post(
        `${apiBaseUrl}/api/v1/predict`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setResult(response.data);
      if (onScanComplete) onScanComplete();
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      if (detail) {
        setError(typeof detail === "string" ? detail : JSON.stringify(detail));
      } else {
        setError(
          "Could not reach prediction endpoint. Check that your FastAPI /api/v1/predict route is live."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const rawProb =
    result?.fraud_probability ?? result?.probability ?? result?.risk_score ?? 0;
  const probNormalized = rawProb > 1 ? rawProb / 100 : rawProb;
  const isFlagged =
    result !== null &&
    (probNormalized >= threshold ||
      result.is_fraud === true ||
      result.prediction === 1);

  return (
    <div className="space-y-6">
      {/* One-Click Demo Presets */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          One-Click Demo:
        </span>
        <button
          type="button"
          onClick={() => applyPreset(NORMAL_PRESET)}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800 transition"
        >
          Try Normal Transaction
        </button>
        <button
          type="button"
          onClick={() => applyPreset(FRAUD_PRESET)}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800 transition"
        >
          Try Suspicious Transaction
        </button>
      </div>

      {/* Scanner Form Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold mb-4">Transaction Parameters</h2>

        <form onSubmit={handleScan} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Time (seconds)
              </label>
              <input
                type="number"
                step="1"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                V1 Feature
              </label>
              <input
                type="number"
                step="0.01"
                value={v1}
                onChange={(e) => setV1(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                V2 Feature
              </label>
              <input
                type="number"
                step="0.01"
                value={v2}
                onChange={(e) => setV2(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                V3 Feature
              </label>
              <input
                type="number"
                step="0.01"
                value={v3}
                onChange={(e) => setV3(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                V4 Feature
              </label>
              <input
                type="number"
                step="0.01"
                value={v4}
                onChange={(e) => setV4(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Interactive Risk Threshold Slider */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Risk Threshold Sensitivity
              </label>
              <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                {(threshold * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
              <span>Strict (10%)</span>
              <span>Balanced (50%)</span>
              <span>Relaxed (90%)</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-60"
          >
            {loading ? "Analyzing transaction..." : "Analyze Risk Score"}
          </button>
        </form>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Prediction Result Card + Explainable Risk Signals */}
      {result && (
        <>
          <div
            className={`rounded-2xl border p-6 shadow-sm ${
              isFlagged
                ? "border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-900/20"
                : "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-900/20"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Scan Result
                </p>
                <h3
                  className={`mt-1 text-2xl font-bold ${
                    isFlagged
                      ? "text-red-700 dark:text-red-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {isFlagged ? "Suspicious / Flagged" : "Normal Transaction"}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Evaluated against your{" "}
                  <span className="font-semibold">
                    {(threshold * 100).toFixed(0)}%
                  </span>{" "}
                  sensitivity threshold.
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fraud Probability
                </p>
                <p
                  className={`text-3xl font-bold font-mono ${
                    isFlagged
                      ? "text-red-700 dark:text-red-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {(probNormalized * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          <RiskExplanationCard
            amount={parseFloat(amount) || 0}
            time={parseFloat(time) || 0}
            v1={parseFloat(v1) || 0}
            v2={parseFloat(v2) || 0}
            v3={parseFloat(v3) || 0}
            v4={parseFloat(v4) || 0}
            isFlagged={isFlagged}
            reasons={result.reasons}
          />
        </>
      )}
    </div>
  );
};