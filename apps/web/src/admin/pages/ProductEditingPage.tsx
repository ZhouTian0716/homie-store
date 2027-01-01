import { Alert, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link as RouterLink, useNavigate, useParams } from "react-router";
import { trpc } from "../../lib/trpc";
import { productsPath } from "../adminNav";
import { EditProductForm } from "../components/EditProductForm";

export function ProductEditingPage() {
  const { productId = "" } = useParams();
  const navigate = useNavigate();
  // Loaded once per visit: a reload in the background must not replace what someone is editing.
  const { data, error } = useQuery(
    trpc.admin.products.get.queryOptions(
      { productId },
      {
        staleTime: Infinity,
        gcTime: 0,
        retry: (failures, { data }) => data?.code !== "NOT_FOUND" && failures < 3,
      }
    )
  );

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Edit product
      </Typography>
      {data && (
        <EditProductForm
          key={productId}
          detail={data}
          onClose={() => void navigate(productsPath)}
        />
      )}
      {!data && !error && <CircularProgress aria-label="Loading" />}
      {error && (
        <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
          <Alert severity="error">
            {error.data?.code === "NOT_FOUND"
              ? "This product does not exist."
              : "Could not load the product. Please try again."}
          </Alert>
          <Button variant="outlined" color="inherit" component={RouterLink} to={productsPath}>
            Back
          </Button>
        </Stack>
      )}
    </>
  );
}
