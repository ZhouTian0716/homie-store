import type { AppRouter } from "@homie/api/trpc";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import type { TRPCClientErrorLike } from "@trpc/client";
import type { FormEventHandler, ReactNode } from "react";
import { SaveError } from "./SaveError";

interface DialogFormProps {
  title: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  saving: boolean;
  /** Something else the form has to wait for, such as an upload. */
  waiting?: boolean;
  error: TRPCClientErrorLike<AppRouter> | null;
  children: ReactNode;
}

/** The content of a create or edit dialog in an admin table. */
export function DialogForm({
  title,
  onSubmit,
  onClose,
  saving,
  waiting = false,
  error,
  children,
}: DialogFormProps) {
  return (
    <form noValidate onSubmit={onSubmit}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ pt: 1 }}>
          {children}
          <SaveError error={error} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" disabled={saving} onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={saving || waiting}>
          Save
        </Button>
      </DialogActions>
    </form>
  );
}
