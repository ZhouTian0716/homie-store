import { createHash } from "node:crypto";
import { createUlid } from "../src/lib/ulid.js";

/**
 * A ULID that is always the same for the same name and date. So seeding twice, or in both dev and
 * prod, gives the same IDs instead of duplicates.
 */
export const seedId = (name: string, createdAt: string) =>
  createUlid(Date.parse(createdAt), createHash("sha256").update(name).digest());
