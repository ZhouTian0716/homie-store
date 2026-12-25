/**
 * Settings that differ per environment. index.html loads them from /config.js before the app
 * starts, so the same build works everywhere. Public: never put secrets here.
 * Local values: public/config.js. Deployed values: infra/lib/web-stack.ts.
 */
interface HomieConfig {
  apiUrl: string;
  /** Shows the API demo at /<language>/demo. */
  demoPage: boolean;
  /** Shows the "Preview site" bar at the top of every page. */
  demoNotice: boolean;
}

declare global {
  interface Window {
    homieConfig: HomieConfig;
  }
}

export const { apiUrl, demoPage, demoNotice } = window.homieConfig;
