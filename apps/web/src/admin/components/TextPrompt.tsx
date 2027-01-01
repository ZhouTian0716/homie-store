import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import { useState, type FormEvent } from "react";

export interface TextPromptProps {
  title: string;
  label: string;
  initialValue: string;
  maxLength: number;
  /** An error to show, or undefined if the value is fine. */
  validate?: (value: string) => string | undefined;
  onSubmit: (value: string) => void;
  onClose: () => void;
}

/** A small dialog that asks for one line of text. */
export function TextPrompt({
  title,
  label,
  initialValue,
  maxLength,
  validate,
  onSubmit,
  onClose,
}: TextPromptProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string>();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation(); // React also sends this to the form the editor is in
    const problem = validate?.(value.trim());
    if (problem) {
      setError(problem);
      return;
    }
    onClose();
    onSubmit(value.trim());
  };

  return (
    // The editor takes the focus back itself.
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" disableRestoreFocus>
      <form noValidate onSubmit={handleSubmit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label={label}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            error={Boolean(error)}
            helperText={error}
            slotProps={{ htmlInput: { maxLength } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Apply
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
