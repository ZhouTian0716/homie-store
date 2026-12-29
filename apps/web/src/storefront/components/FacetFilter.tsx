import type { ProductList } from "@homie/shared/schemas/product";
import ExpandMore from "@mui/icons-material/ExpandMore";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Typography,
} from "@mui/material";

interface FacetFilterProps {
  facet: ProductList["facets"][number];
  selected: string[];
  onToggle: (value: string) => void;
  defaultExpanded: boolean;
}

/** The choices for one attribute, such as metal, with how many products each would show. */
export function FacetFilter({ facet, selected, onToggle, defaultExpanded }: FacetFilterProps) {
  return (
    <Accordion
      disableGutters
      elevation={0}
      square
      defaultExpanded={defaultExpanded}
      sx={{
        bgcolor: "transparent",
        borderTop: 1,
        borderColor: "divider",
        "&::before": { display: "none" },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 0 }}>
        <Typography variant="subtitle2" component="span">
          {facet.label}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 0, pt: 0 }}>
        <FormGroup role="group" aria-label={facet.label}>
          {facet.options.map(({ value, label, count }) => (
            <FormControlLabel
              key={value}
              control={
                <Checkbox
                  size="small"
                  color="secondary"
                  checked={selected.includes(value)}
                  onChange={() => onToggle(value)}
                />
              }
              label={`${label} (${count})`}
              slotProps={{ typography: { variant: "body2" } }}
            />
          ))}
        </FormGroup>
      </AccordionDetails>
    </Accordion>
  );
}
