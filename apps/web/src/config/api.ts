/**
 * Where the API is. `pnpm dev` serves it on port 3000. Deployed sites have no API address yet:
 * it will come from runtime config (Tech Stack §3.8).
 */
export const apiUrl: string = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
