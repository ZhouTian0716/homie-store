import type { ProductList } from "@homie/shared/schemas/product";
import { Box, Skeleton } from "@mui/material";
import { ProductCard } from "./ProductCard";

const placeholders = Array.from({ length: 6 }, (_, index) => index);

interface ProductGridProps {
  /** Undefined during the first load, which shows grey boxes. */
  products: ProductList["items"] | undefined;
  /** Fades the products while newer ones load. */
  isUpdating: boolean;
}

export function ProductGrid({ products, isUpdating }: ProductGridProps) {
  return (
    <Box
      component="ul"
      aria-busy={isUpdating || !products}
      sx={{
        display: "grid",
        gap: { xs: 1.5, sm: 3 },
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" },
        listStyle: "none",
        m: 0,
        p: 0,
        opacity: isUpdating ? 0.5 : 1,
        transition: "opacity 0.2s",
      }}
    >
      {products
        ? products.map((product) => (
            <li key={product.productId}>
              <ProductCard product={product} />
            </li>
          ))
        : placeholders.map((index) => (
            <Skeleton
              key={index}
              component="li"
              variant="rectangular"
              height="auto"
              sx={{ aspectRatio: "3 / 4" }}
            />
          ))}
    </Box>
  );
}
