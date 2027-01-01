import { useEffect } from "react";

/**
 * For pages with a form. While there are unsaved changes, the browser asks before closing or
 * reloading the page. Call the returned function before leaving in any other way: it asks too, and
 * is false if the admin wants to stay.
 */
export function useLeaveWarning(hasChanges: boolean) {
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);

  return () => !hasChanges || window.confirm("Leave without saving your changes?");
}
