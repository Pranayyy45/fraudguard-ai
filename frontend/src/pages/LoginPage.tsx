import React, { useState } from "react";
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ArrowRight,
  Activity,
  Cpu,
  Zap,
} from "lucide-react";

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void> | void;
  onRegister: (email: string, password: string, fullName: string) => Promise<void> | void;
  isDark: boolean;
  onToggleTheme: () => void;
  loading?: boolean;
  error?: string | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  onRegister,
  isDark,
  onToggleTheme,
  loading = false,
  error = null,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegisterMode) {
      await onRegister(email, password, fullName);
    } else {
      await onLogin(email, password);
    }
  };

  return (
    <div
      className={`min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4 sm:p-6 transition-colors duration-300 ${
        isDark ? "dark bg-[#050816] text-slate-100" : "light bg-slate-100 text-slate-900"
      }`}
    >
      {/* Background grid + ambient orbs */}
      <div className="pointer-events-none absolute inset-0 fg-grid-bg opacity-70" />
      <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl fg-orb" />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl fg-orb"
        style={{ animationDelay: "3s" }}
      />

      {/* Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label="Toggle theme"
        className="absolute top-5 right-5 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-500/25 bg-white/10 dark:bg-slate-900/70 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:border-sky-400/60 hover:text-sky-400 transition"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Main Split Container */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-300/60 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/65 backdrop-blur-2xl shadow-2xl shadow-sky-950/20">
        {/* Left Hero / Live Telemetry Showcase */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-10 bg-gradient-to-br from-slate-900 via-[#0b132b] to-[#0f172a] text-white relative overflow-hidden border-r border-slate-800/80">
          <div className="pointer-events-none absolute inset-0 fg-grid-bg opacity-40" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-500 shadow-lg shadow-sky-500/30">
              <div className="absolute inset-0 rounded-2xl border border-sky-400 fg-pulse-ring" />
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">FraudGuard AI</h1>
              <p className="text-xs text-sky-300/80 font-medium tracking-wide uppercase">
                Neural Threat Intelligence
              </p>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-6">
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              Real-time anomaly detection with{" "}
              <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
                explainable AI.
              </span>
            </h2>
            <p className="text-sm text-slate-300/90 leading-relaxed max-w-md">
              Score single or batch transactions in milliseconds using PCA behavioral signals,
              automated risk explanations, and isolated analyst workspaces.
            </p>

            {/* Live Signal Cards */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl border border-slate-700/70 bg-slate-800/50 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">Engine Latency</span>
                  <Zap className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="text-2xl font-bold text-white">18 ms</p>
                <p className="text-[11px] text-emerald-400 mt-0.5">● API Online</p>
              </div>

              <div className="rounded-2xl border border-slate-700/70 bg-slate-800/50 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">Feature Space</span>
                  <Cpu className="h-4 w-4 text-sky-400" />
                </div>
                <p className="text-2xl font-bold text-white">30 Signals</p>
                <p className="text-[11px] text-sky-300/80 mt-0.5">Time · Amount · V1–V28</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
            <Activity className="h-3.5 w-3.5 text-sky-400" />
            <span>Per-user PostgreSQL isolation enabled · End-to-end JWT auth</span>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-2.5 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-500 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">FraudGuard AI</span>
          </div>

          <div className="mb-7">
            <h3 className="text-2xl font-bold tracking-tight">
              {isRegisterMode ? "Create analyst account" : "Welcome back"}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isRegisterMode
                ? "Provision your private fraud monitoring workspace."
                : "Sign in to access your Risk Scanner and Alerts."}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-500 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegisterMode && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 pl-10 pr-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 pl-10 pr-11 py-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold py-3 text-sm shadow-lg shadow-sky-500/25 transition disabled:opacity-60 cursor-pointer"
            >
              <span>
                {loading
                  ? "Authenticating..."
                  : isRegisterMode
                  ? "Create Workspace"
                  : "Sign In"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={() => setIsRegisterMode((prev) => !prev)}
              className="text-sm font-medium text-sky-500 hover:text-sky-400 transition cursor-pointer"
            >
              {isRegisterMode
                ? "Already have an account? Sign in"
                : "Need an analyst account? Register"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};