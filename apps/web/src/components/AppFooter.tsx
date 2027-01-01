import type { PolicyType } from "@homie/shared/schemas/policy";
import {
  Box,
  Button,
  Container,
  IconButton,
  Link,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { lazy, Suspense, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { brand } from "../config/brand";
import { InstagramIcon, WeChatIcon, XiaohongshuIcon } from "../custom-icons";

/** Loaded on the first click, because showing formatted text needs a large library. */
const PolicyDialog = lazy(() =>
  import("./PolicyDialog").then((module) => ({ default: module.PolicyDialog }))
);

/** Not from the schema, which would add Zod to the first page load. */
const policyTypes: PolicyType[] = ["privacy", "terms"];

const columns = [
  { title: "footer.shop", links: ["nav.fine", "nav.fashion", "nav.custom", "nav.wholesale"] },
  {
    title: "footer.care.title",
    links: [
      "footer.care.contact",
      "footer.care.delivery",
      "footer.care.sizeGuide",
      "footer.care.jewelleryCare",
      "footer.care.faq",
    ],
  },
  {
    title: "footer.about.title",
    links: ["footer.about.story", "footer.about.workshops", "footer.about.materials"],
  },
] as const;

const socialLinks = [
  { name: "instagram", Icon: InstagramIcon },
  { name: "wechat", Icon: WeChatIcon },
  { name: "xiaohongshu", Icon: XiaohongshuIcon },
] as const;

/** Placeholder links go nowhere until the real addresses exist. */
const stayOnPage = (event: MouseEvent) => event.preventDefault();

function FooterLink({ children }: { children: ReactNode }) {
  return (
    <Link href="#" onClick={stayOnPage} underline="hover" color="text.secondary" variant="body2">
      {children}
    </Link>
  );
}

/** Design only: nothing is sent or saved until the newsletter is built (Stage 3). */
function NewsletterForm() {
  const { t } = useTranslation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    toast.info(t("footer.newsletter.comingSoon"));
  };

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <Typography id="newsletter-title" variant="h5" component="h2" gutterBottom>
        {t("footer.newsletter.title")}
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
        {t("footer.newsletter.body")}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: "flex-end" }}>
        <TextField
          type="email"
          variant="standard"
          fullWidth
          autoComplete="email"
          placeholder={t("footer.newsletter.placeholder")}
          slotProps={{ htmlInput: { "aria-labelledby": "newsletter-title" } }}
        />
        <Button type="submit" variant="outlined" color="inherit" sx={{ flexShrink: 0 }}>
          {t("footer.newsletter.submit")}
        </Button>
      </Stack>
    </Box>
  );
}

export function AppFooter() {
  const { t } = useTranslation();
  const [openPolicy, setOpenPolicy] = useState<PolicyType>();

  return (
    <Box
      component="footer"
      sx={{ borderTop: 1, borderColor: "divider", bgcolor: "background.paper", mt: "auto" }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: "grid",
            columnGap: 4,
            rowGap: 5,
            gridTemplateColumns: { xs: "1fr 1fr", md: "1fr 1fr 1fr 2fr" },
            py: { xs: 6, md: 8 },
          }}
        >
          {columns.map(({ title, links }) => (
            <Box key={title}>
              <Typography variant="subtitle2" component="h2" sx={{ mb: 2 }}>
                {t(title)}
              </Typography>
              <Stack component="ul" spacing={1.5} sx={{ listStyle: "none", m: 0, p: 0 }}>
                {links.map((link) => (
                  <li key={link}>
                    <FooterLink>{t(link)}</FooterLink>
                  </li>
                ))}
              </Stack>
            </Box>
          ))}
          <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}>
            <NewsletterForm />
            <Stack direction="row" spacing={1} sx={{ mt: 3, ml: -1 }}>
              {socialLinks.map(({ name, Icon }) => (
                <Tooltip key={name} title={t(`footer.social.${name}`)}>
                  <IconButton
                    href="#"
                    onClick={stayOnPage}
                    aria-label={t(`footer.social.${name}`)}
                    sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}
                  >
                    <Icon />
                  </IconButton>
                </Tooltip>
              ))}
            </Stack>
          </Box>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            justifyContent: "space-between",
            alignItems: { sm: "center" },
            borderTop: 1,
            borderColor: "divider",
            py: 3,
          }}
        >
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {t("footer.rights", { year: new Date().getFullYear(), brand: brand.name })}
          </Typography>
          <Stack direction="row" spacing={3}>
            {policyTypes.map((type) => (
              <Link
                key={type}
                component="button"
                aria-haspopup="dialog"
                onClick={() => setOpenPolicy(type)}
                underline="hover"
                color="text.secondary"
                variant="body2"
              >
                {t(`footer.${type}`)}
              </Link>
            ))}
          </Stack>
        </Stack>
      </Container>
      {openPolicy && (
        <Suspense fallback={null}>
          <PolicyDialog type={openPolicy} onClose={() => setOpenPolicy(undefined)} />
        </Suspense>
      )}
    </Box>
  );
}
