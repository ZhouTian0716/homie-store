import { formatLongDate, LongDateFormat } from "@homie/shared/dates";
import type { PolicyType } from "@homie/shared/schemas/policy";
import { CloseOutlined } from "@mui/icons-material";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
  type Theme,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useLocale } from "../app/useLocale";
import { trpc, trpcClient } from "../lib/trpc";
import { RichTextContent } from "../rich-text/RichTextContent";

interface PolicyDialogProps {
  type: PolicyType;
  onClose: () => void;
}

/** A large pop-up with a policy to read. Fills the screen on phones. */
export function PolicyDialog({ type, onClose }: PolicyDialogProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const fullScreen = useMediaQuery<Theme>((theme) => theme.breakpoints.down("sm"));
  const {
    data: policy,
    isPending,
    isError,
    refetch,
  } = useQuery({
    // The API answers in the language of the request, so it is part of the key.
    queryKey: [...trpc.policies.get.queryKey({ type }), locale],
    queryFn: ({ signal }) =>
      trpcClient.policies.get.query({ type }, { signal, context: { locale } }),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={fullScreen}
      aria-labelledby="policy-title"
      slotProps={{ paper: { sx: { height: { sm: "90vh" } } } }}
    >
      <DialogTitle id="policy-title" variant="h4" sx={{ pr: 8 }}>
        {policy?.title ?? t(`footer.${type}`)}
      </DialogTitle>
      <Tooltip title={t("policy.close")}>
        <IconButton
          aria-label={t("policy.close")}
          onClick={onClose}
          sx={{ position: "absolute", top: 16, right: 16 }}
        >
          <CloseOutlined />
        </IconButton>
      </Tooltip>
      <DialogContent dividers sx={{ px: { xs: 2, sm: 6 }, py: 4 }}>
        {isPending && <CircularProgress aria-label={t("policy.loading")} />}
        {isError && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                {t("policy.retry")}
              </Button>
            }
          >
            {t("policy.loadError")}
          </Alert>
        )}
        {policy === null && <Typography>{t("policy.notPublished")}</Typography>}
        {policy && (
          <>
            <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
              {t("policy.updated", {
                date: formatLongDate(policy.publishedAt, locale, LongDateFormat.Seconds),
              })}
            </Typography>
            <RichTextContent content={policy.content} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
