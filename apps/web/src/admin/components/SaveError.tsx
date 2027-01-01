import type { AppRouter } from "@homie/api/trpc";
import { Alert } from "@mui/material";
import type { TRPCClientErrorLike } from "@trpc/client";

/** Why a form could not be saved. Shows nothing without an error. */
export function SaveError({ error }: { error: TRPCClientErrorLike<AppRouter> | null }) {
  if (!error) return null;
  return (
    <Alert severity="error">
      {/* The API words these for the admin, such as "Another variant already uses this SKU." */}
      {error.data?.code === "CONFLICT" ? error.message : "Could not save. Please try again."}
    </Alert>
  );
}
