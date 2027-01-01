import { ExpandLess, ExpandMore } from "@mui/icons-material";
import {
  Collapse,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";
import { type AdminNavGroup, type AdminNavLink, isCurrentPath } from "../adminNav";

const itemStyles = (collapsed: boolean) => ({ minHeight: 48, px: collapsed ? 2.75 : 2 });

/** A sidebar item that opens a page. */
export function SidebarLink({
  item: { label, path, Icon, enabled },
  collapsed,
  onNavigate,
}: {
  item: AdminNavLink;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  const current = isCurrentPath(path, pathname);

  return (
    <ListItem disablePadding>
      <Tooltip title={collapsed ? label : ""} placement="right">
        <ListItemButton
          disabled={!enabled}
          component={RouterLink}
          to={path}
          selected={current}
          aria-current={current ? "page" : undefined}
          onClick={onNavigate}
          sx={itemStyles(collapsed)}
        >
          <ListItemIcon sx={{ minWidth: 40 }}>
            <Icon fontSize="small" />
          </ListItemIcon>
          {!collapsed && <ListItemText primary={label} />}
        </ListItemButton>
      </Tooltip>
    </ListItem>
  );
}

/**
 * A sidebar item that only shows or hides its sub pages. The icon-only sidebar has no room for
 * them, so there it expands the sidebar first.
 */
export function SidebarGroup({
  item: { label, Icon, enabled, children },
  collapsed,
  onExpandSidebar,
  onNavigate,
}: {
  item: AdminNavGroup;
  collapsed: boolean;
  onExpandSidebar?: () => void;
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  const hasCurrentPage = children.some(({ path }) => isCurrentPath(path, pathname));
  // Until someone clicks it, the group is open only while one of its pages is showing.
  const [toggledOpen, setToggledOpen] = useState<boolean>();
  const open = !collapsed && (toggledOpen ?? hasCurrentPage);

  const handleClick = () => {
    if (collapsed) onExpandSidebar?.();
    setToggledOpen(!open);
  };

  return (
    <ListItem disablePadding sx={{ display: "block" }}>
      <Tooltip title={collapsed ? label : ""} placement="right">
        <ListItemButton
          disabled={!enabled}
          selected={hasCurrentPage && !open}
          aria-expanded={open}
          onClick={handleClick}
          sx={itemStyles(collapsed)}
        >
          <ListItemIcon sx={{ minWidth: 40 }}>
            <Icon fontSize="small" />
          </ListItemIcon>
          {!collapsed && (
            <>
              <ListItemText primary={label} />
              {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
            </>
          )}
        </ListItemButton>
      </Tooltip>
      <Collapse in={open} unmountOnExit>
        <List disablePadding aria-label={label}>
          {children.map((page) => {
            const current = isCurrentPath(page.path, pathname);
            return (
              <ListItem key={page.path} disablePadding>
                <ListItemButton
                  disabled={!page.enabled}
                  component={RouterLink}
                  to={page.path}
                  selected={current}
                  aria-current={current ? "page" : undefined}
                  onClick={onNavigate}
                  sx={{ pl: 7 }}
                >
                  <ListItemText primary={page.label} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Collapse>
    </ListItem>
  );
}
