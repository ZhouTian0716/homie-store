import Typography from "@mui/material/Typography";

export function UsersPage() {
  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Users
      </Typography>
      <Typography color="text.secondary">
        No users yet. They will appear here once sign-in is added.
      </Typography>
    </>
  );
}
