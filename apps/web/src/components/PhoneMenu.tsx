import { ENABLED_LOCALES, LOCALES, segmentFromLocale } from "@homie/shared";
import {
  DarkModeOutlined,
  LightModeOutlined,
  Menu as MenuIcon,
  PersonOutlined,
} from "@mui/icons-material";
import {
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Tooltip,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../app/useLocale";
import { useSwitchLocale } from "../app/useSwitchLocale";
import { auth } from "../config/api";
import { useThemeToggle } from "../theme/useThemeToggle";
import { navItems } from "./navItems";
import { SidePanel } from "./SidePanel";

/** On phones: one button for the links and settings that the header shows on wider screens. */
export function PhoneMenu() {
  const { t } = useTranslation();
  const locale = useLocale();
  const switchLocale = useSwitchLocale();
  const theme = useThemeToggle();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Tooltip title={t("nav.openMenu")}>
        <IconButton
          aria-label={t("nav.openMenu")}
          aria-haspopup="dialog"
          color="inherit"
          onClick={() => setOpen(true)}
        >
          <MenuIcon />
        </IconButton>
      </Tooltip>
      <SidePanel title={t("nav.menu")} open={open} onClose={close}>
        <List component="nav" aria-label={t("nav.menu")} disablePadding>
          {navItems.map((item) => (
            <ListItemButton key={item} component="a" href="#ranges" onClick={close}>
              <ListItemText primary={t(`nav.${item}`)} />
            </ListItemButton>
          ))}
        </List>
        <Divider sx={{ my: 1 }} />
        <List disablePadding>
          {auth && (
            <ListItemButton
              component={RouterLink}
              to={`/${segmentFromLocale(locale)}/account`}
              onClick={close}
            >
              <ListItemIcon>
                <PersonOutlined />
              </ListItemIcon>
              <ListItemText primary={t("header.account")} />
            </ListItemButton>
          )}
          <ListItemButton onClick={theme.toggle}>
            <ListItemIcon>
              {theme.isDark ? <LightModeOutlined /> : <DarkModeOutlined />}
            </ListItemIcon>
            <ListItemText primary={theme.label} />
          </ListItemButton>
        </List>
        <Divider sx={{ my: 1 }} />
        <List
          disablePadding
          subheader={<ListSubheader component="div">{t("header.language")}</ListSubheader>}
        >
          {ENABLED_LOCALES.map((option) => (
            <ListItemButton
              key={option}
              selected={option === locale}
              aria-current={option === locale}
              lang={option}
              onClick={() => {
                close();
                switchLocale(option);
              }}
            >
              <ListItemText primary={LOCALES[option].label} />
            </ListItemButton>
          ))}
        </List>
      </SidePanel>
    </>
  );
}
