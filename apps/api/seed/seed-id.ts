import { createHash } from "node:crypto";

const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * A ULID that is always the same for the same name and date. So seeding twice, or in both dev and
 * prod, gives the same IDs instead of duplicates.
 */
export function seedId(name: string, createdAt: string) {
  let time = Date.parse(createdAt);
  let timePart = "";
  for (let i = 0; i < 10; i++) {
    timePart = alphabet.charAt(time % 32) + timePart;
    time = Math.floor(time / 32);
  }
  const hash = createHash("sha256").update(name).digest().subarray(0, 16);
  return timePart + [...hash].map((byte) => alphabet.charAt(byte % 32)).join("");
}
