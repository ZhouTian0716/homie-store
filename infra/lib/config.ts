export const envNames = ["dev", "prod"] as const;
export type EnvName = (typeof envNames)[number];

export function isEnvName(value: unknown): value is EnvName {
  return typeof value === "string" && (envNames as readonly string[]).includes(value);
}

/** Sydney: closest region to the first market. CloudFront itself is global. */
export const region = "ap-southeast-2";

export const projectTag = "homie-store";

/** Websites allowed to call the API from a browser (CORS). A new environment needs an entry here. */
export const webOrigins: Record<EnvName, readonly string[]> = {
  dev: ["https://d368pbbt06kv8d.cloudfront.net", "http://localhost:5173"],
  prod: ["https://dpbx60880bms7.cloudfront.net"],
};
