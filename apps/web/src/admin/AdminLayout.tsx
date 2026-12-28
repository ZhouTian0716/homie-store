import { DEFAULT_LOCALE } from "@homie/shared";
import { LogoutOutlined, MenuOpenOutlined, MenuOutlined } from "@mui/icons-material";
import {
  AppBar,
  Box,
  Button,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, Outlet, useLocation, useNavigate } from "react-router";
import { ThemeModeToggle } from "../components/ThemeModeToggle";
import { brand } from "../config/brand";
import { logOut } from "../lib/auth";
import { createAppTheme } from "../theme/theme";
import { adminNav, adminRoot } from "./adminNav";
import { getSidebarCollapsed, saveSidebarCollapsed } from "./sidebarPreference";

const sidebarWidth = 240;
const collapsedSidebarWidth = 64;
const theme = createAppTheme(DEFAULT_LOCALE);

/**
 * Sidebar, top bar and main area. On large screens the sidebar collapses to icons; on small
 * screens it opens from a menu button.
 */
export function AdminLayout() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(getSidebarCollapsed);
  const desktopWidth = collapsed ? collapsedSidebarWidth : sidebarWidth;
  const collapseLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  const toggleCollapsed = () => {
    setCollapsed(!collapsed);
    saveSidebarCollapsed(!collapsed);
  };

  // Shared components are translated: keep them in English here, whatever the storefront used.
  useLayoutEffect(() => {
    if (i18n.language !== DEFAULT_LOCALE) void i18n.changeLanguage(DEFAULT_LOCALE);
    document.documentElement.lang = DEFAULT_LOCALE;
  }, [i18n]);

  return (
    // Material React Table reads its colours from JavaScript, so it needs the re-render to go dark.
    <ThemeProvider theme={theme} forceThemeRerender>
      <CssBaseline enableColorScheme />
      <Box sx={{ minHeight: "100vh", display: "flex" }}>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            width: desktopWidth,
            flexShrink: 0,
            transition: theme.transitions.create("width"),
            "& .MuiDrawer-paper": {
              width: desktopWidth,
              boxSizing: "border-box",
              overflowX: "hidden",
              transition: theme.transitions.create("width"),
            },
          }}
        >
          <Sidebar collapsed={collapsed} />
        </Drawer>
        <Drawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: sidebarWidth } }}
        >
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </Drawer>

        {/* minWidth: 0 lets wide tables scroll inside the page instead of stretching it. */}
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <AppBar
            position="sticky"
            sx={{ bgcolor: "background.default", borderBottom: 1, borderColor: "divider" }}
          >
            <Toolbar sx={{ gap: 1 }}>
              <IconButton
                aria-label="Open menu"
                color="inherit"
                edge="start"
                onClick={() => setMenuOpen(true)}
                sx={{ display: { md: "none" } }}
              >
                <MenuOutlined />
              </IconButton>
              <Tooltip title={collapseLabel}>
                <IconButton
                  aria-label={collapseLabel}
                  color="inherit"
                  edge="start"
                  onClick={toggleCollapsed}
                  sx={{ display: { xs: "none", md: "inline-flex" } }}
                >
                  {collapsed ? <MenuOutlined /> : <MenuOpenOutlined />}
                </IconButton>
              </Tooltip>
              <Box sx={{ flexGrow: 1 }} />
              <ThemeModeToggle />
              <Button
                color="inherit"
                startIcon={<LogoutOutlined />}
                onClick={() => {
                  // Leave first: otherwise the portal sends signed-out visitors to the sign-in page.
                  void navigate("/");
                  void logOut();
                }}
              >
                Log out
              </Button>
            </Toolbar>
          </AppBar>
          <Box component="main" sx={{ p: { xs: 2, md: 3 } }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

function Sidebar({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  return (
    <Box component="nav" aria-label="Admin">
      <Toolbar sx={{ gap: 1, alignItems: "baseline", pt: 2 }}>
        <Typography variant="h6" component="span" sx={{ letterSpacing: "0.25em" }}>
          {collapsed ? brand.wordmark.charAt(0) : brand.wordmark}
        </Typography>
        {!collapsed && (
          <Typography variant="body2" color="text.secondary">
            Admin
          </Typography>
        )}
      </Toolbar>
      <List>
        {adminNav.map(({ label, path, Icon }) => {
          const current = path === adminRoot ? pathname === path : pathname.startsWith(path);
          return (
            <ListItem key={path} disablePadding>
              <Tooltip title={collapsed ? label : ""} placement="right">
                <ListItemButton
                  component={RouterLink}
                  to={path}
                  selected={current}
                  aria-current={current ? "page" : undefined}
                  onClick={onNavigate}
                  sx={{ minHeight: 48, px: collapsed ? 2.75 : 2 }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  {!collapsed && <ListItemText primary={label} />}
                </ListItemButton>
              </Tooltip>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );
}
