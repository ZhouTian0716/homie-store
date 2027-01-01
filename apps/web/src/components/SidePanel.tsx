import { Close } from "@mui/icons-material";
import { Drawer, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface SidePanelProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Slides in from the right, over the page, with a title and a close button. */
export function SidePanel({ title, open, onClose, children }: SidePanelProps) {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { "aria-labelledby": titleId, sx: { width: 380, maxWidth: "90vw", p: 2 } },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}>
        <Typography id={titleId} variant="h6" component="h2">
          {title}
        </Typography>
        <Tooltip title={t("storefront.close")}>
          <IconButton aria-label={t("storefront.close")} onClick={onClose}>
            <Close />
          </IconButton>
        </Tooltip>
      </Stack>
      {children}
    </Drawer>
  );
}
