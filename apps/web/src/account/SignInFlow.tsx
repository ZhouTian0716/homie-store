import {
  codeSchema,
  forgotPasswordSchema,
  newPasswordSchema,
  resetPasswordSchema,
  signInSchema,
} from "@homie/shared/schemas/account";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  confirmResetPassword,
  confirmSignIn,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  signIn,
  type SignInOutput,
} from "aws-amplify/auth";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { refreshSession } from "../lib/auth";
import { AccountForm } from "./AccountForm";
import { SignUpForm } from "./SignUpForm";

type Step =
  | "signIn"
  | "signUp"
  | "confirmEmail"
  | "forgotPassword"
  | "resetPassword"
  | "twoStepCode"
  | "newPassword";

/** Everything a signed-out visitor can do. Ends by refreshing the session. */
export function SignInFlow() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>("signIn");
  // Kept in memory only, to sign in after the email code without asking again.
  const [login, setLogin] = useState({ email: "", password: "" });
  const { email } = login;

  /** Cognito decides what comes next, such as a two-step code. */
  async function goToNextStep(output: SignInOutput, username: string) {
    switch (output.nextStep.signInStep) {
      case "DONE":
        return refreshSession();
      case "CONFIRM_SIGN_IN_WITH_TOTP_CODE":
        return setStep("twoStepCode");
      case "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED":
        return setStep("newPassword");
      case "CONFIRM_SIGN_UP":
        await resendSignUpCode({ username });
        return setStep("confirmEmail");
      case "RESET_PASSWORD":
        await resetPassword({ username });
        return setStep("resetPassword");
      default:
        throw new Error(`Unexpected sign-in step: ${output.nextStep.signInStep}`);
    }
  }

  async function startSignIn(values: { email: string; password: string }) {
    setLogin(values);
    await goToNextStep(
      await signIn({ username: values.email, password: values.password }),
      values.email
    );
  }

  const forms = {
    signIn: (
      <AccountForm
        schema={signInSchema}
        fields={[
          { name: "email", input: "email" },
          { name: "password", input: "password" },
        ]}
        submitLabel={t("account.signIn.submit")}
        onSubmit={startSignIn}
      />
    ),
    signUp: (
      <SignUpForm
        onSignedUp={(values) => {
          setLogin(values);
          setStep("confirmEmail");
        }}
      />
    ),
    confirmEmail: (
      <AccountForm
        schema={codeSchema}
        fields={[{ name: "code", input: "code" }]}
        submitLabel={t("account.confirmEmail.submit")}
        onSubmit={async ({ code }) => {
          await confirmSignUp({ username: email, confirmationCode: code });
          await startSignIn(login);
        }}
      />
    ),
    forgotPassword: (
      <AccountForm
        schema={forgotPasswordSchema}
        fields={[{ name: "email", input: "email" }]}
        submitLabel={t("account.forgotPassword.submit")}
        onSubmit={async (values) => {
          await resetPassword({ username: values.email });
          setLogin({ email: values.email, password: "" });
          setStep("resetPassword");
        }}
      />
    ),
    resetPassword: (
      <AccountForm
        schema={resetPasswordSchema}
        fields={[
          { name: "code", input: "code" },
          { name: "password", input: "newPassword" },
        ]}
        submitLabel={t("account.resetPassword.submit")}
        onSubmit={async ({ code, password }) => {
          await confirmResetPassword({
            username: email,
            confirmationCode: code,
            newPassword: password,
          });
          await startSignIn({ email, password });
        }}
      />
    ),
    twoStepCode: (
      <AccountForm
        schema={codeSchema}
        fields={[{ name: "code", input: "code" }]}
        submitLabel={t("account.twoStepCode.submit")}
        onSubmit={async ({ code }) =>
          goToNextStep(await confirmSignIn({ challengeResponse: code }), email)
        }
      />
    ),
    newPassword: (
      <AccountForm
        schema={newPasswordSchema}
        fields={[{ name: "password", input: "newPassword" }]}
        submitLabel={t("account.newPassword.submit")}
        onSubmit={async ({ password }) =>
          goToNextStep(await confirmSignIn({ challengeResponse: password }), email)
        }
      />
    ),
  } satisfies Record<Step, React.ReactNode>;

  const links = step === "signIn" ? (["signUp", "forgotPassword"] as const) : (["signIn"] as const);

  return (
    <Stack spacing={3}>
      <div>
        <Typography variant="h4" component="h1" gutterBottom>
          {t(`account.${step}.title`)}
        </Typography>
        <Typography color="text.secondary">{t(`account.${step}.body`, { email })}</Typography>
      </div>
      {/* The key gives each step a fresh form. */}
      <div key={step}>{forms[step]}</div>
      <Stack direction="row" sx={{ flexWrap: "wrap" }}>
        {links.map((target) => (
          <Button key={target} color="inherit" onClick={() => setStep(target)}>
            {t(`account.${target}.link`)}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
}
