import { Alert, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link as RouterLink, useNavigate, useParams } from "react-router";
import { productsPath } from "../adminNav";
import { EditProductForm } from "../components/EditProductForm";
import { adminProductsQuery } from "../adminProducts";

export function ProductEditingPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  // The same list as the Products table, so a product opened from there shows at once.
  const { data: products, isError } = useQuery(adminProductsQuery);
  const product = products?.find((item) => item.productId === productId);

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Edit product
      </Typography>
      {product && (
        <EditProductForm
          key={product.productId}
          product={product}
          onClose={() => void navigate(productsPath)}
        />
      )}
      {!product && !products && !isError && <CircularProgress aria-label="Loading" />}
      {!product && (products || isError) && (
        <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
          <Alert severity="error">
            {products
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
