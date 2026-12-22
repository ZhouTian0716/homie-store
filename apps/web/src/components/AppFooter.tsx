import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { brand } from '../config/brand';

export function AppFooter() {
  const { t } = useTranslation();

  return (
    <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 4, mt: 'auto' }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Typography variant="body2" color="text.secondary">
            {t('footer.rights', { year: new Date().getFullYear(), brand: brand.name })}
          </Typography>
          <Stack direction="row" spacing={3}>
            <Link href="#" underline="hover" color="text.secondary" variant="body2">
              {t('footer.privacy')}
            </Link>
            <Link href="#" underline="hover" color="text.secondary" variant="body2">
              {t('footer.terms')}
            </Link>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
