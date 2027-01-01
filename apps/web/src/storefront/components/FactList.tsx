import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface FactListProps {
  facts: { label: string; value: ReactNode }[];
}

/** Labels on the left, values on the right. */
export function FactList({ facts }: FactListProps) {
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {facts.map(({ label, value }) => (
        <Box
          key={label}
          sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 0.75 }}
        >
          <Typography component="dt" variant="body2" sx={{ color: "text.secondary" }}>
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, textAlign: "right" }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
