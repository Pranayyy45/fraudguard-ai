import React from "react";

interface QuickActionsProps {
  onNavigate: (page: "dashboard" | "scanner" | "batch" | "alerts") => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({ onNavigate }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
      <button
        onClick={() => onNavigate("scanner")}
        className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
      >
        🔍 Scan Transaction
      </button>
      <button
        onClick={() => onNavigate("batch")}
        className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition shadow-sm"
      >
        📤 Upload Batch CSV
      </button>
      <button
        onClick={() => onNavigate("alerts")}
        className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300 dark:hover:bg-red-900/40 transition shadow-sm"
      >
        🚨 View Fraud Alerts
      </button>
    </div>
  );
};