import { segmentFromLocale } from "@homie/shared";
import { PersonOutlined } from "@mui/icons-material";
import {
  AppBar,
  Box,
  Button,
  Container,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../app/useLocale";
import { CartButton } from "../cart/components/CartButton";
import { auth } from "../config/api";
import { brand } from "../config/brand";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { navItems } from "./navItems";
import { PhoneMenu } from "./PhoneMenu";
import { ThemeModeToggle } from "./ThemeModeToggle";

/** Phones are too narrow for all of it, so there a menu holds everything except the cart. */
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
          <Box sx={{ display: { xs: "none", sm: "flex" }, gap: 1 }}>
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
          </Box>
          <CartButton />
          <Box sx={{ display: { sm: "none" } }}>
            <PhoneMenu />
          </Box>
        </Toolbar>
        <Box
          component="nav"
          sx={{
            display: { xs: "none", sm: "flex" },
            justifyContent: "center",
            gap: { sm: 0.5, md: 3 },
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
