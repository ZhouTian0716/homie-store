import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { errorKey } from "./errorKey";

/** What each input looks like. The rules come from the schema. */
const inputs = {
  email: { type: "email", autoComplete: "username" },
  password: { type: "password", autoComplete: "current-password" },
  newPassword: { type: "password", autoComplete: "new-password" },
  code: { type: "text", autoComplete: "one-time-code" },
} as const;

interface AccountFormProps<T extends FieldValues> {
  schema: z.ZodType<T, T>;
  fields: { name: Path<T>; input: keyof typeof inputs }[];
  submitLabel: string;
  /** If it throws, the form shows a translated message. */
  onSubmit: (values: T) => Promise<unknown>;
}

export function AccountForm<T extends FieldValues>({
  schema,
  fields,
  submitLabel,
  onSubmit,
}: AccountFormProps<T>) {
  const { t } = useTranslation();
  const [error, setError] = useState<unknown>();
  const { register, handleSubmit, formState } = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(fields.map(({ name }) => [name, ""])) as DefaultValues<T>,
  });

  const submit = handleSubmit(async (values) => {
    setError(undefined);
    try {
      await onSubmit(values as T);
    } catch (caught) {
      setError(caught);
    }
  });

  return (
    <Stack component="form" noValidate onSubmit={submit} spacing={2}>
      {error !== undefined && <Alert severity="error">{t(errorKey(error))}</Alert>}
      {fields.map(({ name, input }, index) => {
        const invalid = Boolean(formState.errors[name]);
        const hint = invalid || input === "newPassword";
        return (
          <TextField
            key={name}
            {...register(name)}
            {...inputs[input]}
            label={t(`account.fields.${input}`)}
            error={invalid}
            helperText={hint ? t(`account.rules.${input}`) : undefined}
            autoFocus={index === 0}
            slotProps={{ htmlInput: input === "code" ? { inputMode: "numeric" } : {} }}
          />
        );
      })}
      <Button type="submit" variant="contained" size="large" disabled={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </Stack>
  );
}
