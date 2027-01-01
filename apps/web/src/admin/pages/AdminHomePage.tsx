import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { Link as RouterLink } from "react-router";
import { adminNavPages, adminRoot } from "../adminNav";

export function AdminHomePage() {
  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Admin portal
      </Typography>
      <Grid container spacing={2}>
        {adminNavPages
          .filter(({ path }) => path !== adminRoot)
          .map(({ label, path, Icon }) => (
            <Grid key={path} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
              <Card variant="outlined" sx={{ height: "100%" }}>
                <CardActionArea component={RouterLink} to={path} sx={{ height: "100%" }}>
                  <CardContent>
                    <Icon color="secondary" />
                    <Typography sx={{ mt: 1 }}>{label}</Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
      </Grid>
    </>
  );
}
