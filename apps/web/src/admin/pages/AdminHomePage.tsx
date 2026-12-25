import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Link as RouterLink } from "react-router";
import { adminNav, adminRoot } from "../adminNav";

export function AdminHomePage() {
  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Admin portal
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        {adminNav
          .filter(({ path }) => path !== adminRoot)
          .map(({ label, path, Icon }) => (
            <Card key={path} variant="outlined" sx={{ width: { sm: 220 } }}>
              <CardActionArea component={RouterLink} to={path}>
                <CardContent>
                  <Icon color="secondary" />
                  <Typography sx={{ mt: 1 }}>{label}</Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
      </Stack>
    </>
  );
}
