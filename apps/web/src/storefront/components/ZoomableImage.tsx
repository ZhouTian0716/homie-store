import { Box } from "@mui/material";
import { useState, type SyntheticEvent } from "react";
import InnerImageZoom from "react-inner-image-zoom";
import "react-inner-image-zoom/lib/styles.min.css";
import { ProductImage } from "../../components/ProductImage";
import { mediaUrl } from "../../lib/productMedia";

/** How many times larger than the frame. */
const zoom = 2.5;
/** A picture must be at least this many times larger than the frame, or zooming shows no detail. */
const minDetail = 1.5;

interface ZoomableImageProps {
  /** Path from the product's `media`. Give the component a new key when it changes. */
  path: string;
  alt: string;
}

/**
 * A square product picture that zooms in where the mouse is. On a touch screen, a tap zooms in and
 * dragging moves the picture, full screen on a phone.
 */
export function ZoomableImage({ path, alt }: ZoomableImageProps) {
  const [failed, setFailed] = useState(false);
  /** Compared with the picture's own size. Undefined until it loads, or if it is too small. */
  const [scale, setScale] = useState<number>();
  const url = mediaUrl(path);
  if (!url || failed) return <ProductImage path={undefined} alt={alt} />;

  const handleLoad = ({ currentTarget: image }: SyntheticEvent<HTMLImageElement>) => {
    const shortSide = Math.min(image.naturalWidth, image.naturalHeight);
    const frame = image.clientWidth;
    if (shortSide < frame * minDetail) return;
    // At least as high as the window, so it fills the screen of a tall phone.
    setScale(Math.max(frame * zoom, window.innerHeight) / shortSide);
  };

  return (
    <Box
      sx={{
        "& .iiz": { display: "block", pointerEvents: scale ? "auto" : "none" },
        "& .iiz__img": { width: "100%", aspectRatio: "1", objectFit: "cover" },
      }}
    >
      <InnerImageZoom
        src={url}
        imgAttributes={{ alt, onLoad: handleLoad, onError: () => setFailed(true) }}
        zoomType="hover"
        zoomScale={scale}
        zoomPreload // without it, quick mouse movements make the picture flicker
        fullscreenOnMobile
        hideHint={!scale}
      />
    </Box>
  );
}
