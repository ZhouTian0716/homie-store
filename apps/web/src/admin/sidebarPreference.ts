const STORAGE_KEY = "homie.adminSidebarCollapsed";

export function saveSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, String(collapsed));
  } catch {
    // Storage can be blocked (private mode); the choice then lasts until the page reloads.
  }
}

export function getSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false; // storage blocked
  }
}
