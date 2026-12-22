export const envNames = ['dev', 'prod'] as const;
export type EnvName = (typeof envNames)[number];

export function isEnvName(value: unknown): value is EnvName {
  return typeof value === 'string' && (envNames as readonly string[]).includes(value);
}

/** Sydney: closest region to the first market. CloudFront itself is global. */
export const region = 'ap-southeast-2';

export const projectTag = 'homie-store';
