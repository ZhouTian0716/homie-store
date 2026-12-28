import { randomBytes } from "node:crypto";

const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** An ID that sorts by time: 10 characters of time, then 16 from the bytes. */
export function createUlid(time = Date.now(), bytes: Uint8Array = randomBytes(16)) {
  let timePart = "";
  for (let i = 0; i < 10; i++) {
    timePart = alphabet.charAt(time % 32) + timePart;
    time = Math.floor(time / 32);
  }
  return timePart + [...bytes.subarray(0, 16)].map((byte) => alphabet.charAt(byte % 32)).join("");
}
