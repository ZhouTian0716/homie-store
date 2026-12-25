import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Link as RouterLink } from "react-router";
import { adminRoot } from "../adminNav";

export function AdminNotFoundPage() {
  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Page not found
      </Typography>
      <Button variant="contained" component={RouterLink} to={adminRoot}>
        Back to admin home
      </Button>
    </>
  );
}
