import AutoAwesomeOutlined from "@mui/icons-material/AutoAwesomeOutlined";
import DesignServicesOutlined from "@mui/icons-material/DesignServicesOutlined";
import DiamondOutlined from "@mui/icons-material/DiamondOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { SvgIconComponent } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";

// Placeholder visuals until real (or AI-generated demo) photography arrives.
const ranges: { key: "fine" | "fashion" | "custom" | "wholesale"; Icon: SvgIconComponent }[] = [
  { key: "fine", Icon: DiamondOutlined },
  { key: "fashion", Icon: AutoAwesomeOutlined },
  { key: "custom", Icon: DesignServicesOutlined },
  { key: "wholesale", Icon: Inventory2Outlined },
];

export function HomePage() {
  const { t } = useTranslation();

  return (
    <>
      <Box
        component="section"
        sx={(theme) => {
          const { palette } = theme.vars;
          return {
            py: { xs: 10, md: 16 },
            background: `radial-gradient(ellipse at 70% 20%, rgba(${palette.secondary.mainChannel} / 0.22), transparent 60%),
            linear-gradient(180deg, ${palette.background.paper}, ${palette.background.default})`,
          };
        }}
      >
        <Container maxWidth="md" sx={{ textAlign: "center" }}>
          <Typography variant="overline" color="secondary">
            {t("hero.eyebrow")}
          </Typography>
          <Typography
            variant="h1"
            sx={{ fontSize: { xs: "2.4rem", md: "3.75rem" }, mt: 1, mb: 3, lineHeight: 1.15 }}
          >
            {t("hero.title")}
          </Typography>
          <Typography
            variant="h6"
            component="p"
            color="text.secondary"
            sx={{ fontWeight: 400, maxWidth: 640, mx: "auto", mb: 5 }}
          >
            {t("hero.subtitle")}
          </Typography>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ justifyContent: "center" }}
          >
            <Button variant="contained" size="large" component={RouterLink} to="/storefront">
              {t("hero.primaryAction")}
            </Button>
            <Button variant="outlined" size="large" color="inherit" href="#ranges">
              {t("hero.secondaryAction")}
            </Button>
          </Stack>
        </Container>
      </Box>

      <Container component="section" id="ranges" maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Typography
          variant="h3"
          align="center"
          sx={{ mb: 6, fontSize: { xs: "2rem", md: "2.5rem" } }}
        >
          {t("ranges.title")}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gap: 3,
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          }}
        >
          {ranges.map(({ key, Icon }) => (
            <Card key={key} variant="outlined" sx={{ height: "100%", bgcolor: "background.paper" }}>
              <Box
                sx={({ vars }) => ({
                  aspectRatio: "4 / 5",
                  display: "grid",
                  placeItems: "center",
                  background: `linear-gradient(160deg, rgba(${vars.palette.secondary.mainChannel} / 0.18), rgba(${vars.palette.secondary.mainChannel} / 0.04))`,
                })}
              >
                <Icon sx={{ fontSize: 56, color: "secondary.main" }} />
              </Box>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  {t(`ranges.${key}.title`)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {t(`ranges.${key}.body`)}
                </Typography>
                <Typography variant="overline" color="secondary">
                  {t("ranges.comingSoon")}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Container>
    </>
  );
}
