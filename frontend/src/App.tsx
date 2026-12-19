import { useEffect, useState } from "react";
import { ShieldAlert, LayoutDashboard, ScanSearch, Bell, LogOut, Upload } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import api from "./services/api";
import type { AnalyticsSummary, FraudAlert, Transaction, User } from "./types";

type Tab = "dashboard" | "scanner" | "batch" | "alerts";

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("fraudguard_token"));
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");

  // Auth state
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Data state
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);

  // Single Scanner state
  const [timeVal, setTimeVal] = useState("406");
  const [amountVal, setAmountVal] = useState("149.62");
  const [v1, setV1] = useState("-1.3598");
  const [v4, setV4] = useState("1.3781");
  const [v14, setV14] = useState("-0.3111");
  const [v17, setV17] = useState("0.2079");
  const [scanResult, setScanResult] = useState<Transaction | null>(null);
  const [scanLoading, setScanLoading] = useState(false);

  // Batch CSV state
  const [batchFile, setBatchFile] = useState<File | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchSummary, setBatchSummary] = useState<{
    total_processed: number;
    suspicious_flagged: number;
    normal_count: number;
  } | null>(null);
  const [batchError, setBatchError] = useState("");

  const loadData = async () => {
    try {
      const [meRes, sumRes, txRes, alertRes] = await Promise.all([
        api.get<User>("/auth/me"),
        api.get<AnalyticsSummary>("/analytics/summary"),
        api.get<Transaction[]>("/transactions"),
        api.get<FraudAlert[]>("/alerts"),
      ]);
      setUser(meRes.data);
      setSummary(sumRes.data);
      setTransactions(txRes.data);
      setAlerts(alertRes.data);
    } catch {
      handleLogout();
    }
  };

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isRegister) {
        await api.post("/auth/register", { email, full_name: fullName, password });
      }
      const form = new URLSearchParams();
      form.append("username", email);
      form.append("password", password);
      const res = await api.post<{ access_token: string }>("/auth/login", form, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      localStorage.setItem("fraudguard_token", res.data.access_token);
      setToken(res.data.access_token);
    } catch (err: any) {
      setAuthError(err?.response?.data?.detail || "Authentication failed. Is FastAPI running?");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("fraudguard_token");
    setToken(null);
    setUser(null);
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanLoading(true);
    try {
      const payload = {
        Time: parseFloat(timeVal) || 0,
        Amount: parseFloat(amountVal) || 0,
        V1: parseFloat(v1) || 0,
        V4: parseFloat(v4) || 0,
        V14: parseFloat(v14) || 0,
        V17: parseFloat(v17) || 0,
      };
      const res = await api.post<Transaction>("/predictions/single", payload);
      setScanResult(res.data);
      await loadData();
    } finally {
      setScanLoading(false);
    }
  };

  const handleBatchUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchFile) return;
    setBatchLoading(true);
    setBatchError("");
    try {
      const formData = new FormData();
      formData.append("file", batchFile);
      const res = await api.post("/predictions/batch", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setBatchSummary(res.data);
      await loadData();
    } catch (err: any) {
      setBatchError(err?.response?.data?.detail || "Batch upload failed.");
    } finally {
      setBatchLoading(false);
    }
  };

  const handleAlertUpdate = async (id: number, status: "REVIEWED_SAFE" | "CONFIRMED_SUSPICIOUS") => {
    await api.patch(`/alerts/${id}`, {
      review_status: status,
      reviewer_notes: `Marked as ${status} via dashboard`,
    });
    await loadData();
  };

  if (!token) {
    return (
      <div className="auth-wrap">
        <div className="card auth-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <ShieldAlert size={28} color="#60a5fa" />
            <h2>FraudGuard AI</h2>
          </div>
          <p style={{ color: "var(--muted)", marginBottom: 20, fontSize: "0.9rem" }}>
            {isRegister ? "Create an analyst account" : "Sign in to the Fraud Detection Dashboard"}
          </p>
          {authError && (
            <div style={{ color: "#f87171", marginBottom: 12, fontSize: "0.85rem" }}>{authError}</div>
          )}
          <form onSubmit={handleAuth}>
            {isRegister && (
              <>
                <label>Full Name</label>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </>
            )}
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="btn" style={{ width: "100%", marginTop: 8 }} type="submit">
              {isRegister ? "Register & Login" : "Login"}
            </button>
          </form>
          <button
            className="nav-btn"
            style={{ justifyContent: "center", marginTop: 12 }}
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? "Already have an account? Sign in" : "Need an account? Register"}
          </button>
        </div>
      </div>
    );
  }

  const chartData = [
    { name: "Normal", count: summary?.normal_transactions || 0, color: "#10b981" },
    { name: "Suspicious", count: summary?.suspicious_transactions || 0, color: "#ef4444" },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ShieldAlert size={22} /> FraudGuard AI
        </div>
        <button className={`nav-btn ${tab === "dashboard" ? "active" : ""}`} onClick={() => setTab("dashboard")}>
          <LayoutDashboard size={18} /> Dashboard
        </button>
        <button className={`nav-btn ${tab === "scanner" ? "active" : ""}`} onClick={() => setTab("scanner")}>
          <ScanSearch size={18} /> Risk Scanner
        </button>
        <button className={`nav-btn ${tab === "batch" ? "active" : ""}`} onClick={() => setTab("batch")}>
          <Upload size={18} /> Batch CSV Upload
        </button>
        <button className={`nav-btn ${tab === "alerts" ? "active" : ""}`} onClick={() => setTab("alerts")}>
          <Bell size={18} /> Fraud Alerts ({alerts.filter((a) => a.review_status === "PENDING").length})
        </button>
        <div style={{ marginTop: "auto", borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <div style={{ fontSize: "0.85rem", color: "var(--muted)", marginBottom: 8 }}>
            {user?.full_name || user?.email}
          </div>
          <button className="nav-btn" onClick={handleLogout}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <main className="main">
        {tab === "dashboard" && (
          <>
            <h1 style={{ marginBottom: 20 }}>Analytics Overview</h1>
            <div className="grid-4">
              <div className="card">
                <div className="kpi-label">Total Scanned</div>
                <div className="kpi-val">{summary?.total_transactions ?? 0}</div>
              </div>
              <div className="card">
                <div className="kpi-label">Normal Transactions</div>
                <div className="kpi-val" style={{ color: "var(--success)" }}>
                  {summary?.normal_transactions ?? 0}
                </div>
              </div>
              <div className="card">
                <div className="kpi-label">Suspicious Flagged</div>
                <div className="kpi-val" style={{ color: "var(--danger)" }}>
                  {summary?.suspicious_transactions ?? 0}
                </div>
              </div>
              <div className="card">
                <div className="kpi-label">Active ML Model</div>
                <div className="kpi-val" style={{ fontSize: "1.1rem", marginTop: 8 }}>
                  {summary?.best_model || "Loaded"}
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Prediction Distribution</h3>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {summary?.model_metrics && summary.model_metrics.length > 0 && (
              <div className="card">
                <h3 style={{ marginBottom: 16 }}>Model Evaluation Metrics</h3>
                <table>
                  <thead>
                    <tr>
                      {Object.keys(summary.model_metrics[0]).map((key) => (
                        <th key={key}>{key.toUpperCase()}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.model_metrics.map((row, idx) => (
                      <tr key={idx}>
                        {Object.values(row).map((val, cIdx) => (
                          <td key={cIdx}>
                            {typeof val === "number" ? val.toFixed(4) : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Recent Transactions</h3>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Amount ($)</th>
                    <th>Risk Score</th>
                    <th>Status</th>
                    <th>Model</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ color: "var(--muted)" }}>
                        No transactions scanned yet. Open the Risk Scanner tab to run one.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td>#{tx.id}</td>
                        <td>${tx.amount.toFixed(2)}</td>
                        <td>{(tx.risk_score * 100).toFixed(2)}%</td>
                        <td>
                          <span className={`badge ${tx.prediction_label === "SUSPICIOUS" ? "badge-suspicious" : "badge-normal"}`}>
                            {tx.prediction_label}
                          </span>
                        </td>
                        <td style={{ color: "var(--muted)" }}>{tx.model_version}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "scanner" && (
          <>
            <h1 style={{ marginBottom: 20 }}>Single Transaction Risk Scanner</h1>
            <div className="grid-2">
              <div className="card">
                <form onSubmit={handleScan}>
                  <label>Time (seconds since first transaction)</label>
                  <input value={timeVal} onChange={(e) => setTimeVal(e.target.value)} required />
                  <label>Amount ($)</label>
                  <input value={amountVal} onChange={(e) => setAmountVal(e.target.value)} required />
                  <div className="grid-2">
                    <div>
                      <label>V1 (PCA)</label>
                      <input value={v1} onChange={(e) => setV1(e.target.value)} />
                    </div>
                    <div>
                      <label>V4 (PCA)</label>
                      <input value={v4} onChange={(e) => setV4(e.target.value)} />
                    </div>
                    <div>
                      <label>V14 (PCA)</label>
                      <input value={v14} onChange={(e) => setV14(e.target.value)} />
                    </div>
                    <div>
                      <label>V17 (PCA)</label>
                      <input value={v17} onChange={(e) => setV17(e.target.value)} />
                    </div>
                  </div>
                  <button className="btn" type="submit" disabled={scanLoading} style={{ width: "100%" }}>
                    {scanLoading ? "Analyzing..." : "Analyze Transaction Risk"}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 16 }}>Latest Prediction Result</h3>
                {!scanResult ? (
                  <p style={{ color: "var(--muted)" }}>
                    Submit a transaction on the left to score it with your trained ML model.
                  </p>
                ) : (
                  <div>
                    <div style={{ marginBottom: 12 }}>
                      <span className={`badge ${scanResult.prediction_label === "SUSPICIOUS" ? "badge-suspicious" : "badge-normal"}`}>
                        {scanResult.prediction_label}
                      </span>
                    </div>
                    <div className="kpi-label">Fraud Probability</div>
                    <div className="kpi-val" style={{ marginBottom: 16 }}>
                      {(scanResult.risk_score * 100).toFixed(2)}%
                    </div>
                    <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
                      Model: <strong>{scanResult.model_version}</strong>
                    </p>
                    <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: 6 }}>
                      Amount: <strong>${scanResult.amount.toFixed(2)}</strong>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === "batch" && (
          <>
            <h1 style={{ marginBottom: 20 }}>Batch CSV Upload</h1>
            <div className="grid-2">
              <div className="card">
                <form onSubmit={handleBatchUpload}>
                  <label>Select Transaction CSV (must include Time, Amount)</label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setBatchFile(e.target.files?.[0] || null)}
                    required
                  />
                  {batchError && (
                    <div style={{ color: "#f87171", marginBottom: 12, fontSize: "0.85rem" }}>
                      {batchError}
                    </div>
                  )}
                  <button className="btn" type="submit" disabled={batchLoading || !batchFile} style={{ width: "100%" }}>
                    {batchLoading ? "Scoring CSV..." : "Upload & Scan Batch"}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 16 }}>Batch Results</h3>
                {!batchSummary ? (
                  <p style={{ color: "var(--muted)" }}>
                    Upload a CSV file (up to 500 rows) to score transactions in bulk and automatically generate alerts.
                  </p>
                ) : (
                  <div className="grid-4" style={{ marginBottom: 0 }}>
                    <div>
                      <div className="kpi-label">Processed</div>
                      <div className="kpi-val">{batchSummary.total_processed}</div>
                    </div>
                    <div>
                      <div className="kpi-label">Normal</div>
                      <div className="kpi-val" style={{ color: "var(--success)" }}>
                        {batchSummary.normal_count}
                      </div>
                    </div>
                    <div>
                      <div className="kpi-label">Suspicious</div>
                      <div className="kpi-val" style={{ color: "var(--danger)" }}>
                        {batchSummary.suspicious_flagged}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === "alerts" && (
          <>
            <h1 style={{ marginBottom: 20 }}>Fraud Alerts Review Queue</h1>
            <div className="card">
              <table>
                <thead>
                  <tr>
                    <th>Alert ID</th>
                    <th>Transaction ID</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ color: "var(--muted)" }}>
                        No suspicious alerts flagged yet.
                      </td>
                    </tr>
                  ) : (
                    alerts.map((a) => (
                      <tr key={a.id}>
                        <td>#{a.id}</td>
                        <td>Tx #{a.transaction_id}</td>
                        <td>
                          <span
                            className={`badge ${
                              a.review_status === "PENDING"
                                ? "badge-pending"
                                : a.review_status === "REVIEWED_SAFE"
                                ? "badge-normal"
                                : "badge-suspicious"
                            }`}
                          >
                            {a.review_status}
                          </span>
                        </td>
                        <td style={{ display: "flex", gap: 8 }}>
                          <button
                            className="btn btn-success"
                            style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                            onClick={() => handleAlertUpdate(a.id, "REVIEWED_SAFE")}
                          >
                            Mark Safe
                          </button>
                          <button
                            className="btn btn-danger"
                            style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                            onClick={() => handleAlertUpdate(a.id, "CONFIRMED_SUSPICIOUS")}
                          >
                            Confirm Fraud
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}