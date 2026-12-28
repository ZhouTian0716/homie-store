import type { Money } from "@homie/shared/schemas/catalogue";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { useState } from "react";

type FieldProps = Omit<TextFieldProps, "type" | "value" | "onChange">;

interface NumberFieldProps extends FieldProps {
  value: number | null;
  /** Null when the field is empty. */
  onChange: (value: number | null) => void;
}

/** Keeps what was typed, so "4." does not turn into "4" halfway through typing "4.2". */
export function NumberField({ value, onChange, ...props }: NumberFieldProps) {
  const [text, setText] = useState(value === null ? "" : String(value));
  return (
    <TextField
      {...props}
      type="number"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(event.target.value === "" ? null : Number(event.target.value));
      }}
    />
  );
}

interface MoneyFieldProps extends FieldProps {
  value: Money | null;
  currency: Money["currency"];
  onChange: (value: Money | null) => void;
}

/** Shows dollars or yuan, and stores cents or fen. */
export function MoneyField({ value, currency, onChange, ...props }: MoneyFieldProps) {
  return (
    <NumberField
      {...props}
      value={value && value.amount / 100}
      onChange={(amount) =>
        onChange(amount === null ? null : { amount: Math.round(amount * 100), currency })
      }
    />
  );
}
