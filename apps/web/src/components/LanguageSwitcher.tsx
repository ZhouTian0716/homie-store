import { ENABLED_LOCALES, LOCALES, segmentFromLocale } from '@homie/shared';
import Translate from '@mui/icons-material/Translate';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useLocale } from '../app/useLocale';

/** Switches language by changing the first URL segment, keeping the rest of the page path. */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const switchTo = (next: (typeof ENABLED_LOCALES)[number]) => {
    setAnchor(null);
    const rest = pathname.split('/').slice(2).join('/');
    void navigate(`/${segmentFromLocale(next)}${rest ? `/${rest}` : ''}${search}${hash}`);
  };

  return (
    <>
      <Button
        color="inherit"
        startIcon={<Translate fontSize="small" />}
        aria-label={t('header.language')}
        aria-haspopup="menu"
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ minWidth: 0, px: 1.5 }}
      >
        {LOCALES[locale].shortLabel}
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        {ENABLED_LOCALES.map((option) => (
          <MenuItem
            key={option}
            selected={option === locale}
            lang={option}
            onClick={() => switchTo(option)}
          >
            {LOCALES[option].label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
