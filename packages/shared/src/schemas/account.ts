import { z } from "zod";
import { profileSchema } from "./user-profile";

const email = z.email();
/** Must match the password policy in infra/lib/auth-stack.ts. */
const newPassword = z.string().min(10).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/);
/** The 6 digits from an email or an authenticator app. */
const code = z
  .string()
  .trim()
  .regex(/^\d{6}$/);

export const signInSchema = z.object({ email, password: z.string().min(1) });
export const signUpSchema = z.object({ email, password: newPassword, ...profileSchema.shape });
export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUp = z.output<typeof signUpSchema>;
export const codeSchema = z.object({ code });
export const newPasswordSchema = z.object({ password: newPassword });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ code, password: newPassword });
