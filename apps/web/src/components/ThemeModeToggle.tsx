import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { useColorScheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

/** Starts from the device setting; a click switches to the other mode and remembers it. */
export function ThemeModeToggle() {
  const { t } = useTranslation();
  const { mode, systemMode, setMode } = useColorScheme();

  const current = mode === 'system' ? systemMode : mode;
  const isDark = current === 'dark';
  const label = isDark ? t('header.themeToLight') : t('header.themeToDark');

  return (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        onClick={() => setMode(isDark ? 'light' : 'dark')}
        color="inherit"
      >
        {isDark ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  );
}
