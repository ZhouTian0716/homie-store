import { segmentFromLocale } from "@homie/shared";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../app/useLocale";
import { auth } from "../config/api";
import { brand } from "../config/brand";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeModeToggle } from "./ThemeModeToggle";

const navItems = ["fine", "fashion", "custom", "wholesale"] as const;

export function AppHeader() {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <AppBar
      position="sticky"
      sx={{
        bgcolor: "background.default",
        borderBottom: 1,
        borderColor: "divider",
        backdropFilter: "blur(8px)",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 1 }}>
          <Typography
            component={RouterLink}
            to={`/${segmentFromLocale(locale)}`}
            variant="h5"
            sx={{
              color: "text.primary",
              textDecoration: "none",
              letterSpacing: "0.35em",
              fontWeight: 500,
              flexGrow: 1,
            }}
          >
            {brand.wordmark}
          </Typography>
          <LanguageSwitcher />
          <ThemeModeToggle />
          {auth && (
            <Tooltip title={t("header.account")}>
              <IconButton
                aria-label={t("header.account")}
                component={RouterLink}
                to={`/${segmentFromLocale(locale)}/account`}
                color="inherit"
              >
                <PersonOutlined />
              </IconButton>
            </Tooltip>
          )}
        </Toolbar>
        <Box
          component="nav"
          sx={{
            display: "flex",
            justifyContent: { xs: "flex-start", md: "center" },
            gap: { xs: 0.5, md: 3 },
            overflowX: "auto",
            pb: 1,
          }}
        >
          {navItems.map((item) => (
            <Button
              key={item}
              href="#ranges"
              color="inherit"
              size="small"
              sx={{ whiteSpace: "nowrap", color: "text.secondary" }}
            >
              {t(`nav.${item}`)}
            </Button>
          ))}
        </Box>
      </Container>
    </AppBar>
  );
}
