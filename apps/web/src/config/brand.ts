/**
 * Branding lives in one place so the name, logo text and colours can change without touching
 * components (Business Plan §6 "Rebranding"). Later this comes from the store record in the API.
 */
export const brand = {
  name: 'Homie Store',
  wordmark: 'HOMIE',
  /** Shown on every page until the real launch (Business Plan §5.1 "Demo notice"). */
  demoMode: true,
} as const;
