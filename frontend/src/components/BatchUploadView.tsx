import React, { useRef, useState } from "react";
import axios from "axios";

interface BatchUploadViewProps {
  apiBaseUrl: string;
  token: string;
  onUploadComplete?: () => void;
}

interface BatchResultRow {
  row_id?: number | string;
  amount?: number | string;
  Amount?: number | string;
  probability?: number;
  fraud_probability?: number;
  risk_score?: number;
  prediction?: number | string;
  is_fraud?: boolean;
}

export const BatchUploadView: React.FC<BatchUploadViewProps> = ({
  apiBaseUrl,
  token,
  onUploadComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<BatchResultRow[]>([]);
  const [summary, setSummary] = useState<{
    total: number;
    normal: number;
    flagged: number;
  } | null>(null);

  const handleFileSelect = (selected: File | null) => {
    setError("");
    setResults([]);
    setSummary(null);

    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      return;
    }
    setFile(selected);
  };

  // Generate & download a ready-to-test sample CSV
  const handleDownloadSample = () => {
    const headers = ["Time", "V1", "V2", "V3", "V4", "Amount"];
    const rows = [
      ["3600", "-0.52", "0.78", "1.15", "-0.34", "42.50"],
      ["84200", "-4.65", "3.92", "-5.18", "4.40", "2499.99"],
      ["12400", "1.12", "0.24", "0.65", "0.18", "19.99"],
      ["91500", "-5.10", "4.15", "-4.80", "3.95", "1875.00"],
      ["45000", "0.35", "-0.42", "0.91", "-0.12", "128.40"],
    ];

    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fraudguard-sample.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please choose a CSV file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);
    setSummary(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(
        `${apiBaseUrl}/api/v1/predict/batch`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const data = response.data;
      const rows: BatchResultRow[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.predictions)
        ? data.predictions
        : [];

      setResults(rows);

      const flaggedCount = rows.filter((r) => {
        const p = r.fraud_probability ?? r.probability ?? r.risk_score ?? 0;
        const normalized = p > 1 ? p / 100 : p;
        return r.is_fraud === true || r.prediction === 1 || normalized >= 0.5;
      }).length;

      setSummary({
        total: data?.total_scanned ?? rows.length,
        flagged: data?.suspicious_count ?? flaggedCount,
        normal:
          data?.normal_count ??
          Math.max(0, (data?.total_scanned ?? rows.length) - flaggedCount),
      });

      if (onUploadComplete) onUploadComplete();
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      if (detail) {
        setError(typeof detail === "string" ? detail : JSON.stringify(detail));
      } else {
        setError(
          "Could not process batch upload. Make sure your FastAPI /api/v1/predict/batch endpoint is live."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExportResults = () => {
    if (results.length === 0) return;

    const headers = ["Row", "Amount", "Fraud Probability", "Status"];
    const rows = results.map((r, idx) => {
      const p = r.fraud_probability ?? r.probability ?? r.risk_score ?? 0;
      const normalized = p > 1 ? p / 100 : p;
      const flagged =
        r.is_fraud === true || r.prediction === 1 || normalized >= 0.5;

      return [
        r.row_id ?? idx + 1,
        r.amount ?? r.Amount ?? "N/A",
        `${(normalized * 100).toFixed(1)}%`,
        flagged ? "Suspicious" : "Normal",
      ];
    });

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fraudguard-batch-results-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Batch CSV Scanner</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Upload a CSV of transactions to score them all at once.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSample}
          className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition"
        >
          📄 Download Sample CSV
        </button>
      </div>

      {/* Drag & Drop Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const droppedFile = e.dataTransfer.files?.[0] || null;
          handleFileSelect(droppedFile);
        }}
        className={`rounded-2xl border-2 border-dashed p-10 text-center transition ${
          dragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
            : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
        />

        <p className="text-3xl mb-3">📤</p>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {file ? (
            <>
              Selected file:{" "}
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {file.name}
              </span>
            </>
          ) : (
            "Drag and drop your CSV file here, or click to browse"
          )}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Supports standard transaction CSVs (Time, V1–V4 / V28, Amount)
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
          >
            Choose CSV File
          </button>

          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || loading}
            className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? "Scanning batch..." : "Run Batch Scan"}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Batch Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total Processed
            </p>
            <p className="mt-1 text-3xl font-bold">{summary.total}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">Normal</p>
            <p className="mt-1 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {summary.normal}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Suspicious Flagged
            </p>
            <p className="mt-1 text-3xl font-bold text-red-600 dark:text-red-400">
              {summary.flagged}
            </p>
          </div>
        </div>
      )}

      {/* Results Table */}
      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              Scan Results ({results.length} rows)
            </h3>
            <button
              type="button"
              onClick={handleExportResults}
              className="px-4 py-1.5 rounded-xl text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              ⬇️ Export Results CSV
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Risk Score</th>
                  <th className="px-4 py-3">Prediction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {results.slice(0, 50).map((row, idx) => {
                  const p =
                    row.fraud_probability ??
                    row.probability ??
                    row.risk_score ??
                    0;
                  const normalized = p > 1 ? p / 100 : p;
                  const flagged =
                    row.is_fraud === true ||
                    row.prediction === 1 ||
                    normalized >= 0.5;

                  return (
                    <tr
                      key={row.row_id ?? idx}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.row_id ?? idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        {row.amount ?? row.Amount ?? "—"}
                      </td>
                      <td
                        className={`px-4 py-3 font-semibold ${
                          flagged
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {(normalized * 100).toFixed(1)}%
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                            flagged
                              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                          }`}
                        >
                          {flagged ? "Suspicious" : "Normal"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};