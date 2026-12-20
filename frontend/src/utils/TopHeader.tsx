import React, { useState } from "react";
import type { SavedAccount, ThemeMode } from "./storage";

interface TopHeaderProps {
  title: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeEmail: string;
  savedAccounts: SavedAccount[];
  onSwitchAccount: (account: SavedAccount) => void;
  onAddAccount: () => void;
  onLogout: (email: string) => void;
  onOpenMobileMenu: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  title,
  theme,
  onToggleTheme,
  activeEmail,
  savedAccounts,
  onSwitchAccount,
  onAddAccount,
  onLogout,
  onOpenMobileMenu,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800">
      {/* Left: Mobile Menu + Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 rounded-lg md:hidden text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          ☰
        </button>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
          {title}
        </h1>
      </div>

      {/* Right: Theme Toggle + Account Switcher */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleTheme}
          className="px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
          title="Toggle theme"
        >
          {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {activeEmail ? activeEmail[0].toUpperCase() : "U"}
            </span>
            <span className="hidden sm:inline max-w-[140px] truncate">
              {activeEmail}
            </span>
            <span>▾</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900 p-2">
              <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Accounts
              </div>

              <div className="space-y-1">
                {savedAccounts.map((acc) => {
                  const isActive = acc.email === activeEmail;
                  return (
                    <button
                      key={acc.email}
                      onClick={() => {
                        setMenuOpen(false);
                        if (!isActive) onSwitchAccount(acc);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition ${
                        isActive
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-medium"
                          : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{acc.email}</span>
                      {isActive && <span className="text-xs">✓</span>}
                    </button>
                  );
                })}
              </div>

              <div className="my-2 border-t border-slate-200 dark:border-slate-800" />

              <button
                onClick={() => {
                  setMenuOpen(false);
                  onAddAccount();
                }}
                className="w-full text-left px-3 py-2 text-sm rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                + Add another account
              </button>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  onLogout(activeEmail);
                }}
                className="w-full text-left px-3 py-2 text-sm rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};