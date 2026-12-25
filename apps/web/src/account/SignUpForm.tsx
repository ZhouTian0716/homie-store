import { zodResolver } from "@hookform/resolvers/zod";
import { signUpSchema, type SignUp, type SignUpInput } from "@homie/shared/schemas/account";
import { emptyProfile, toCognitoAttributes } from "@homie/shared/schemas/user-profile";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { signUp } from "aws-amplify/auth";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useLocale } from "../app/useLocale";
import { errorKey } from "./errorKey";
import { NameFields, OptionalProfileFields } from "./ProfileFields";

interface SignUpFormProps {
  onSignedUp: (login: { email: string; password: string }) => void;
}

export function SignUpForm({ onSignedUp }: SignUpFormProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [showOptional, setShowOptional] = useState(false);
  const [error, setError] = useState<unknown>();
  const form = useForm<SignUpInput, unknown, SignUp>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", ...emptyProfile },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ email, password, ...profile }) => {
    setError(undefined);
    // Cognito refuses blank values at sign-up, so leave those out.
    const given = Object.entries(toCognitoAttributes(profile)).filter(([, value]) => value !== "");
    try {
      await signUp({
        username: email,
        password,
        options: { userAttributes: { ...Object.fromEntries(given), email, locale } },
      });
      onSignedUp({ email, password });
    } catch (caught) {
      setError(caught);
    }
  });

  return (
    <FormProvider {...form}>
      <Stack component="form" noValidate onSubmit={submit} spacing={2}>
        {error !== undefined && <Alert severity="error">{t(errorKey(error))}</Alert>}
        <NameFields />
        <TextField
          {...form.register("email")}
          type="email"
          label={t("account.fields.email")}
          autoComplete="username"
          required
          error={Boolean(errors.email)}
          helperText={errors.email && t("account.rules.email")}
        />
        <TextField
          {...form.register("password")}
          type="password"
          label={t("account.fields.newPassword")}
          autoComplete="new-password"
          required
          error={Boolean(errors.password)}
          helperText={t("account.rules.newPassword")}
        />
        {showOptional ? (
          <OptionalProfileFields />
        ) : (
          <Button
            color="inherit"
            onClick={() => setShowOptional(true)}
            sx={{ alignSelf: "flex-start" }}
          >
            {t("account.profile.addOptional")}
          </Button>
        )}
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
          {t("account.signUp.submit")}
        </Button>
      </Stack>
    </FormProvider>
  );
}
