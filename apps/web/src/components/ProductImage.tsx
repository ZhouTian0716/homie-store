import { Box } from "@mui/material";
import { useState } from "react";
import { mediaUrl } from "../lib/productMedia";

const placeholder = "/product-placeholder.svg";

interface ProductImageProps {
  /** Path from the product's `media`. Without one, this shows a placeholder. */
  path: string | undefined;
  alt: string;
}

/** A square product picture as wide as its container. Also shows the placeholder if loading fails. */
export function ProductImage({ path, alt }: ProductImageProps) {
  const [failedPath, setFailedPath] = useState<string>();
  const url = path && path !== failedPath ? mediaUrl(path) : undefined;
  return (
    <Box
      component="img"
      src={url ?? placeholder}
      alt={alt}
      loading="lazy"
      onError={() => setFailedPath(path)}
      sx={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover" }}
    />
  );
}
