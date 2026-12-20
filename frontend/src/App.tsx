import React, { useEffect, useState } from "react";
import axios from "axios";
import { TopHeader } from "./utils/TopHeader";
import { QuickActions } from "./components/QuickActions";
import {
  getSavedAccounts,
  getSavedTheme,
  removeAccount,
  saveAccount,
  type SavedAccount,
  setSavedTheme,
  switchToAccount,
  type ThemeMode,
} from "./utils/storage";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://fraudguard-ai-6byx.onrender.com";

type Page = "dashboard" | "scanner" | "batch" | "alerts";

interface SummaryData {
  total_scanned?: number;
  normal_count?: number;
  suspicious_count?: number;
  model_name?: string;
}

export default function App() {
  // Theme state
  const [theme, setTheme] = useState<ThemeMode>(getSavedTheme());

  // Navigation state
  const [activePage, setActivePage] = useState<Page>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth & Multi-Account state
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(
    getSavedAccounts()
  );
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token")
  );
  const [activeEmail, setActiveEmail] = useState<string>(
    getSavedAccounts()[0]?.email || ""
  );
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(!token);

  // Auth form state
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard data state
  const [summary, setSummary] = useState<SummaryData>({
    total_scanned: 0,
    normal_count: 0,
    suspicious_count: 0,
    model_name: "XGBoost",
  });
  const [alerts, setAlerts] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Apply theme on load & change
  useEffect(() => {
    setSavedTheme(theme);
  }, [theme]);

  // Fetch dashboard data whenever token changes
  useEffect(() => {
    if (!token) {
      setShowAuthScreen(true);
      return;
    }

    const fetchDashboardData = async () => {
      setDataLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      try {
        const [meRes, summaryRes, alertsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/v1/auth/me`, { headers }),
          axios.get(`${API_BASE_URL}/api/v1/dashboard/summary`, { headers }),
          axios.get(`${API_BASE_URL}/api/v1/alerts`, { headers }),
        ]);

        if (meRes.data?.email) {
          setActiveEmail(meRes.data.email);
          setSavedAccounts(saveAccount(meRes.data.email, token));
        }

        if (summaryRes.data) {
          setSummary(summaryRes.data);
        }

        if (Array.isArray(alertsRes.data)) {
          setAlerts(alertsRes.data);
        }
      } catch (err: any) {
        if (err?.response?.status === 401) {
          handleLogout(activeEmail);
        }
      } finally {
        setDataLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  // Toggle dark/light theme
  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Handle Login / Register
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const endpoint = isRegister
        ? "/api/v1/auth/register"
        : "/api/v1/auth/login";

      const response = await axios.post(`${API_BASE_URL}${endpoint}`, {
        email,
        password,
      });

      const newToken = response.data?.access_token || response.data?.token;

      if (newToken) {
        const updated = saveAccount(email, newToken);
        setSavedAccounts(updated);
        setActiveEmail(email);
        setToken(newToken);
        setShowAuthScreen(false);
        setEmail("");
        setPassword("");
      } else if (isRegister) {
        setIsRegister(false);
        setAuthError("Account created! Please log in.");
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;

      if (detail) {
        setAuthError(
          typeof detail === "string" ? detail : JSON.stringify(detail)
        );
      } else if (status === 401) {
        setAuthError("Invalid email or password.");
      } else if (status === 400) {
        setAuthError("Account already exists. Please log in instead.");
      } else {
        setAuthError(
          "Server is waking up or unreachable. Please wait 30 seconds and try again."
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  // Switch between saved accounts
  const handleSwitchAccount = (account: SavedAccount) => {
    switchToAccount(account);
    setActiveEmail(account.email);
    setToken(account.token);
    setShowAuthScreen(false);
    setActivePage("dashboard");
  };

  // Add another account
  const handleAddAccount = () => {
    setAuthError("");
    setIsRegister(false);
    setEmail("");
    setPassword("");
    setShowAuthScreen(true);
  };

  // Log out active account (and switch to next saved account if one exists)
  const handleLogout = (emailToRemove: string) => {
    const remaining = removeAccount(emailToRemove);
    setSavedAccounts(remaining);

    if (remaining.length > 0) {
      const next = remaining[0];
      localStorage.setItem("token", next.token);
      setActiveEmail(next.email);
      setToken(next.token);
    } else {
      localStorage.removeItem("token");
      setActiveEmail("");
      setToken(null);
      setShowAuthScreen(true);
    }
  };

  // Page Titles
  const pageTitles: Record<Page, string> = {
    dashboard: "Analytics Overview",
    scanner: "Risk Scanner",
    batch: "Batch CSV Upload",
    alerts: `Fraud Alerts (${alerts.length})`,
  };

  // Auth Screen View
  if (showAuthScreen || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 px-4 transition-colors">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                🛡️ FraudGuard AI
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {isRegister
                  ? "Create your account"
                  : "Sign in to the Fraud Detection Dashboard"}
              </p>
            </div>
            <button
              onClick={handleToggleTheme}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
          </div>

          {authError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {authLoading
                ? "Connecting to server..."
                : isRegister
                ? "Register & Login"
                : "Login"}
            </button>
          </form>

          <div className="mt-5 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsRegister((prev) => !prev);
                setAuthError("");
              }}
              className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              {isRegister
                ? "Already have an account? Login"
                : "Need an account? Register"}
            </button>

            {token && (
              <button
                type="button"
                onClick={() => setShowAuthScreen(false)}
                className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                ← Back to active dashboard ({activeEmail})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main Authenticated App Layout
  const navItems: { id: Page; label: string; icon: string }[] = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "scanner", label: "Risk Scanner", icon: "🔍" },
    { id: "batch", label: "Batch CSV Upload", icon: "📤" },
    { id: "alerts", label: `Fraud Alerts (${alerts.length})`, icon: "🚨" },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-transform md:static md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <span className="text-lg font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">
            🛡️ FraudGuard AI
          </span>
          <button
            className="md:hidden text-slate-500"
            onClick={() => setMobileMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          title={pageTitles[activePage]}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          activeEmail={activeEmail}
          savedAccounts={savedAccounts}
          onSwitchAccount={handleSwitchAccount}
          onAddAccount={handleAddAccount}
          onLogout={handleLogout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
          {dataLoading && (
            <div className="mb-4 text-sm text-blue-600 dark:text-blue-400">
              Syncing with backend...
            </div>
          )}

          {activePage === "dashboard" && (
            <>
              <QuickActions onNavigate={setActivePage} />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Total Scanned
                  </p>
                  <p className="mt-2 text-3xl font-bold">
                    {summary.total_scanned ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Normal Transactions
                  </p>
                  <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                    {summary.normal_count ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Suspicious Flagged
                  </p>
                  <p className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">
                    {summary.suspicious_count ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Active ML Model
                  </p>
                  <p className="mt-2 text-2xl font-bold">
                    {summary.model_name || "XGBoost"}
                  </p>
                </div>
              </div>
            </>
          )}

          {activePage === "scanner" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold mb-2">Risk Scanner</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Connect your existing Risk Scanner form component here.
              </p>
            </div>
          )}

          {activePage === "batch" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold mb-2">Batch CSV Upload</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Connect your existing Batch CSV Upload component here.
              </p>
            </div>
          )}

          {activePage === "alerts" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold mb-4">Fraud Alerts</h2>
              {alerts.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No suspicious transactions flagged yet.
                </p>
              ) : (
                <pre className="text-xs overflow-auto rounded-lg bg-slate-100 p-4 dark:bg-slate-800">
                  {JSON.stringify(alerts, null, 2)}
                </pre>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}