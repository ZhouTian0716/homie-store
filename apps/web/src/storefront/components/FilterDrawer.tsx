import Close from "@mui/icons-material/Close";
import FilterList from "@mui/icons-material/FilterList";
import { Box, Button, Drawer, IconButton, Tooltip } from "@mui/material";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** On phones and small tablets: a button that opens the filters over the page. */
export function FilterDrawer({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Box sx={{ display: { md: "none" } }}>
      <Button
        variant="outlined"
        color="inherit"
        startIcon={<FilterList />}
        onClick={() => setOpen(true)}
      >
        {t("storefront.filters")}
      </Button>
      <Drawer
        open={open}
        onClose={close}
        sx={{ display: { md: "none" } }}
        slotProps={{ paper: { "aria-label": t("storefront.filters"), sx: { width: 300, p: 2 } } }}
      >
        <Tooltip title={t("storefront.close")}>
          <IconButton
            aria-label={t("storefront.close")}
            onClick={close}
            sx={{ alignSelf: "flex-end" }}
          >
            <Close />
          </IconButton>
        </Tooltip>
        {children}
      </Drawer>
    </Box>
  );
}
