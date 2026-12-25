import { z } from "zod";

/** A user as admins see them in the user list. */
export const userSchema = z.object({
  /** Cognito `sub`. */
  id: z.string(),
  email: z.string(),
  /** Names and phone are blank if the user has not given them. */
  givenName: z.string(),
  familyName: z.string(),
  phone: z.string(),
  /** Path of the profile picture in the user media bucket. */
  picture: z.string().nullable(),
  type: z.enum(["Admin", "Customer"]),
  status: z.enum(["Active", "Email not confirmed", "Password reset needed", "Disabled"]),
  createdAt: z.iso.datetime(),
  /** Last sign-in or signed-in visit, to about an hour. Null if not seen since we began recording. */
  lastActiveAt: z.iso.datetime().nullable(),
});
export type User = z.infer<typeof userSchema>;
