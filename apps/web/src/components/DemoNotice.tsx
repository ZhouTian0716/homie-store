import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useTranslation } from "react-i18next";
import { brand } from "../config/brand";

export function DemoNotice() {
  const { t } = useTranslation();
  if (!brand.demoMode) return null;

  return (
    <Box
      role="note"
      sx={{ bgcolor: "secondary.main", color: "secondary.contrastText", py: 0.75, px: 2 }}
    >
      <Typography variant="body2" align="center" sx={{ fontSize: 13, letterSpacing: "0.02em" }}>
        {t("demoNotice")}
      </Typography>
    </Box>
  );
}
