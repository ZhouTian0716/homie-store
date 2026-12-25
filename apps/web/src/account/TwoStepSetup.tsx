import { codeSchema } from "@homie/shared/schemas/account";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { setUpTOTP, updateMFAPreference, verifyTOTPSetup } from "aws-amplify/auth";
import { QRCodeSVG } from "qrcode.react";
import { useTranslation } from "react-i18next";
import { brand } from "../config/brand";
import { refreshSession } from "../lib/auth";
import { AccountForm } from "./AccountForm";
import { errorKey } from "./errorKey";

/** Connects an authenticator app: scan the QR code, then prove it works with one code. */
export function TwoStepSetup({ email }: { email: string }) {
  const { t } = useTranslation();
  const { data, error } = useQuery({
    queryKey: ["two-step-setup"],
    queryFn: async () => {
      const setup = await setUpTOTP();
      return {
        secret: setup.sharedSecret,
        uri: setup.getSetupUri(brand.name, email).toString(),
      };
    },
    // Each call replaces the previous secret, so never refetch while the code is on screen.
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });

  if (error) return <Alert severity="error">{t(errorKey(error))}</Alert>;
  if (!data) return null;

  return (
    <Stack spacing={2}>
      <Typography>{t("account.twoStep.scan")}</Typography>
      {/* Always black on white, so phones can read it in dark mode. */}
      <Box sx={{ bgcolor: "#fff", p: 2, alignSelf: "flex-start", lineHeight: 0 }}>
        <QRCodeSVG value={data.uri} size={180} title={t("account.twoStep.qrCode")} />
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ wordBreak: "break-all" }}>
        {t("account.twoStep.manual", { secret: data.secret })}
      </Typography>
      <AccountForm
        schema={codeSchema}
        fields={[{ name: "code", input: "code" }]}
        submitLabel={t("account.twoStep.submit")}
        onSubmit={async ({ code }) => {
          await verifyTOTPSetup({ code });
          await updateMFAPreference({ totp: "PREFERRED" });
          await refreshSession();
        }}
      />
    </Stack>
  );
}
