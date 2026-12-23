import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  LogOut,
  Sun,
  Moon,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Search,
  RefreshCw,
} from "lucide-react";
import { LoginPage } from "./pages/LoginPage";

const API_BASE =
  import.meta.env.VITE_API_URL || "https://fraudguard-ai-backend.onrender.com";

interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
}

interface Summary {
  total_transactions: number;
  normal_transactions: number;
  suspicious_transactions: number;
  suspicious_percentage: number;
  best_model?: string;
}

interface PredictionResult {
  id?: number;
  risk_score: number;
  prediction_label: string;
  model_version: string;
  reasons?: string[];
}

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("fg_token")
  );
  const [user, setUser] = useState<User | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem("fg_theme");
    return saved ? saved === "dark" : true;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dashboard state
  const [summary, setSummary] = useState<Summary | null>(null);
  const [timeVal, setTimeVal] = useState("406");
  const [amountVal, setAmountVal] = useState("149.62");
  const [v1Val, setV1Val] = useState("-1.3598");
  const [v2Val, setV2Val] = useState("-0.0727");
  const [v3Val, setV3Val] = useState("2.5363");
  const [v4Val, setV4Val] = useState("1.3781");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState<PredictionResult | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      root.classList.remove("light");
      localStorage.setItem("fg_theme", "dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      localStorage.setItem("fg_theme", "light");
    }
  }, [isDark]);

  // Fetch user profile & summary when authenticated
  const fetchDashboard = async (authToken: string) => {
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [meRes, sumRes] = await Promise.all([
        fetch(`${API_BASE}/api/v1/auth/me`, { headers }),
        fetch(`${API_BASE}/api/v1/analytics/summary`, { headers }),
      ]);

      if (!meRes.ok) {
        handleLogout();
        return;
      }

      const meData = await meRes.json();
      setUser(meData);

      if (sumRes.ok) {
        const sumData = await sumRes.json();
        setSummary(sumData);
      }
    } catch {
      // Keep session; backend may be waking up
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboard(token);
    }
  }, [token]);

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const formBody = new URLSearchParams();
      formBody.append("username", email);
      formBody.append("password", password);

      const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody.toString(),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Invalid email or password");
      }

      localStorage.setItem("fg_token", data.access_token);
      setToken(data.access_token);
    } catch (err: any) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (
    email: string,
    password: string,
    fullName: string
  ) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Registration failed");
      }

      // Auto-login right after registering
      await handleLogin(email, password);
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("fg_token");
    setToken(null);
    setUser(null);
    setSummary(null);
    setScanResult(null);
    setError(null);
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setScanLoading(true);
    setScanResult(null);

    try {
      const payload: Record<string, number> = {
        Time: parseFloat(timeVal) || 0,
        Amount: parseFloat(amountVal) || 0,
        V1: parseFloat(v1Val) || 0,
        V2: parseFloat(v2Val) || 0,
        V3: parseFloat(v3Val) || 0,
        V4: parseFloat(v4Val) || 0,
      };
      for (let i = 5; i <= 28; i++) {
        payload[`V${i}`] = 0;
      }

      const res = await fetch(`${API_BASE}/api/v1/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setScanResult(data);
        fetchDashboard(token);
      }
    } finally {
      setScanLoading(false);
    }
  };

  // Unauthenticated view -> New Command Center LoginPage
  if (!token) {
    return (
      <LoginPage
        onLogin={handleLogin}
        onRegister={handleRegister}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        loading={loading}
        error={error}
      />
    );
  }

  // Authenticated Dashboard view
  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark
          ? "dark bg-[#050816] text-slate-100"
          : "light bg-slate-100 text-slate-900"
      }`}
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">
                FraudGuard AI
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {user?.email || "Analyst Workspace"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => token && fetchDashboard(token)}
              aria-label="Refresh metrics"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 transition cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 transition cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 dark:text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Total Transactions</span>
              <Activity className="h-4 w-4 text-sky-500" />
            </div>
            <p className="text-3xl font-bold mt-2">
              {summary?.total_transactions ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Suspicious Flagged</span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="text-3xl font-bold mt-2 text-rose-500">
              {summary?.suspicious_transactions ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Fraud Rate</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-3xl font-bold mt-2">
              {summary?.suspicious_percentage ?? 0}%
            </p>
          </div>
        </div>

        {/* Single Transaction Risk Scanner */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-5">
            <Search className="h-5 w-5 text-sky-500" />
            <h2 className="text-lg font-bold tracking-tight">
              Single Transaction Risk Scanner
            </h2>
          </div>

          <form
            onSubmit={handleScan}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
          >
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                Time (s)
              </label>
              <input
                value={timeVal}
                onChange={(e) => setTimeVal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                Amount ($)
              </label>
              <input
                value={amountVal}
                onChange={(e) => setAmountVal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                V1
              </label>
              <input
                value={v1Val}
                onChange={(e) => setV1Val(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                V2
              </label>
              <input
                value={v2Val}
                onChange={(e) => setV2Val(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                V3
              </label>
              <input
                value={v3Val}
                onChange={(e) => setV3Val(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                V4
              </label>
              <input
                value={v4Val}
                onChange={(e) => setV4Val(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
            </div>

            <div className="col-span-2 sm:col-span-3 lg:col-span-6 pt-2">
              <button
                type="submit"
                disabled={scanLoading}
                className="rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold px-6 py-2.5 text-sm shadow-lg shadow-sky-500/20 transition cursor-pointer disabled:opacity-60"
              >
                {scanLoading ? "Analyzing Transaction..." : "Run Risk Scan"}
              </button>
            </div>
          </form>

          {scanResult && (
            <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full ${
                    scanResult.prediction_label === "SUSPICIOUS"
                      ? "bg-rose-500/15 text-rose-500"
                      : "bg-emerald-500/15 text-emerald-500"
                  }`}
                >
                  {scanResult.prediction_label}
                </span>
                <span className="text-sm font-semibold">
                  Risk Score: {(scanResult.risk_score * 100).toFixed(2)}%
                </span>
              </div>
              {scanResult.reasons && scanResult.reasons.length > 0 && (
                <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-2">
                  {scanResult.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}