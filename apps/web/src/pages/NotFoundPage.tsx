import { segmentFromLocale } from "@homie/shared";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../app/useLocale";

export function NotFoundPage() {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <Container maxWidth="sm" sx={{ py: 16, textAlign: "center" }}>
      <Typography variant="h3" gutterBottom>
        {t("notFound.title")}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        {t("notFound.body")}
      </Typography>
      <Button variant="contained" component={RouterLink} to={`/${segmentFromLocale(locale)}`}>
        {t("notFound.home")}
      </Button>
    </Container>
  );
}
