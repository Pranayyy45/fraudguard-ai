export type ThemeMode = "dark" | "light";

export interface SavedAccount {
  email: string;
  token: string;
  lastUsed: number;
}

const THEME_KEY = "fraudguard_theme";
const ACCOUNTS_KEY = "fraudguard_saved_accounts";
const ACTIVE_TOKEN_KEY = "token"; // Matches standard JWT localStorage key

export function getSavedTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === "light" ? "light" : "dark";
}

export function setSavedTheme(theme: ThemeMode): void {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function getSavedAccounts(): SavedAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveAccount(email: string, token: string): SavedAccount[] {
  const existing = getSavedAccounts().filter((a) => a.email !== email);
  const updated: SavedAccount[] = [
    { email, token, lastUsed: Date.now() },
    ...existing,
  ];
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updated));
  localStorage.setItem(ACTIVE_TOKEN_KEY, token);
  return updated;
}

export function removeAccount(email: string): SavedAccount[] {
  const updated = getSavedAccounts().filter((a) => a.email !== email);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updated));
  return updated;
}

export function switchToAccount(account: SavedAccount): void {
  localStorage.setItem(ACTIVE_TOKEN_KEY, account.token);
  saveAccount(account.email, account.token);
}