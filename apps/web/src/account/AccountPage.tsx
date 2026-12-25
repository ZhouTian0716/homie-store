import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, Navigate, useLocation } from "react-router";
import { logOut, sessionQuery, type Session } from "../lib/auth";
import { ProfileForm } from "./ProfileForm";
import { ProfilePicture } from "./ProfilePicture";
import { SignInFlow } from "./SignInFlow";
import { TwoStepSetup } from "./TwoStepSetup";

/** Passed by the admin portal when it sends someone here (React Router `state`). */
export interface AccountPageState {
  /** Where to go after signing in. */
  returnTo?: string;
  notice?: "adminOnly";
}

export function AccountPage() {
  const { t } = useTranslation();
  const { data: session, isPending, isError } = useQuery(sessionQuery);
  const { returnTo, notice } = (useLocation().state ?? {}) as AccountPageState;

  if (isPending) return null;
  if (session && returnTo) return <Navigate to={returnTo} replace />;

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 6, md: 10 } }}>
      {isError && <Alert severity="error">{t("account.errors.general")}</Alert>}
      {session && <Account session={session} notice={notice} />}
      {session === null && <SignInFlow />}
    </Container>
  );
}

function Account({ session, notice }: { session: Session; notice: AccountPageState["notice"] }) {
  const { t } = useTranslation();
  const [settingUp, setSettingUp] = useState(false);

  return (
    <Stack spacing={3}>
      <div>
        <Typography variant="h4" component="h1" gutterBottom>
          {t("account.title")}
        </Typography>
        <Typography color="text.secondary">{session.email}</Typography>
      </div>
      {notice && !session.isAdmin && (
        <Alert severity="info">{t(`account.notices.${notice}`)}</Alert>
      )}

      <Stack spacing={2}>
        <Typography variant="h6" component="h2">
          {t("account.profile.title")}
        </Typography>
        <ProfilePicture />
        <ProfileForm />
      </Stack>

      <Stack spacing={1}>
        <Typography variant="h6" component="h2">
          {t("account.twoStep.title")}
        </Typography>
        {session.hasMfa ? (
          <Alert severity="success">{t("account.twoStep.on")}</Alert>
        ) : settingUp ? (
          <TwoStepSetup email={session.email} />
        ) : (
          <>
            <Typography color="text.secondary">{t("account.twoStep.body")}</Typography>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => setSettingUp(true)}
              sx={{ alignSelf: "flex-start" }}
            >
              {t("account.twoStep.start")}
            </Button>
          </>
        )}
      </Stack>

      <Stack direction="row" spacing={1}>
        {session.isAdmin && (
          <Button variant="contained" component={RouterLink} to="/admin-portal">
            {t("account.adminPortal")}
          </Button>
        )}
        <Button color="inherit" onClick={() => void logOut()}>
          {t("account.logOut")}
        </Button>
      </Stack>
    </Stack>
  );
}
