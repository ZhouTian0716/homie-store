import { styled } from "@mui/material";

/** The look of formatted text, both in the editor and on public pages. */
export const RichTextBody = styled("div")(({ theme }) => ({
  ...theme.typography.body1,
  overflowWrap: "anywhere",
  "& h2": { ...theme.typography.h5, margin: "1.6em 0 0.6em" },
  "& h3": { ...theme.typography.h6, margin: "1.4em 0 0.5em" },
  "& h4": { ...theme.typography.subtitle1, fontWeight: 600, margin: "1.2em 0 0.4em" },
  "& p": { margin: "0 0 0.9em", minHeight: "1.5em" }, // keeps empty lines visible
  "& ul, & ol": { margin: "0 0 0.9em", paddingLeft: "1.6em" },
  "& li > p": { margin: "0 0 0.3em" },
  "& a": { color: "inherit", textDecoration: "underline" },
  "& blockquote": {
    margin: "0 0 0.9em",
    paddingLeft: "1em",
    borderLeft: `3px solid ${theme.vars!.palette.divider}`,
    color: theme.vars!.palette.text.secondary,
  },
  "& hr": {
    margin: "1.6em 0",
    border: 0,
    borderTop: `1px solid ${theme.vars!.palette.divider}`,
  },
  "& img": { maxWidth: "100%", height: "auto !important" },
  "& .tableWrapper": { overflowX: "auto", margin: "0 0 0.9em" },
  "& table": { width: "100%", borderCollapse: "collapse" },
  "& th, & td": {
    position: "relative",
    minWidth: 80,
    padding: "8px 12px",
    border: `1px solid ${theme.vars!.palette.divider}`,
    textAlign: "left",
    verticalAlign: "top",
  },
  "& th": { backgroundColor: theme.vars!.palette.action.hover },
  "& th > p, & td > p": { margin: 0 },
  "& > :first-of-type": { marginTop: 0 },
}));
