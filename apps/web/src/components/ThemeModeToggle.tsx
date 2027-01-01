import { DarkModeOutlined, LightModeOutlined } from "@mui/icons-material";
import { IconButton, Tooltip } from "@mui/material";
import { useThemeToggle } from "../theme/useThemeToggle";

/** Switches between light and dark mode. */
export function ThemeModeToggle() {
  const { isDark, label, toggle } = useThemeToggle();

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={toggle} color="inherit">
        {isDark ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  );
}
