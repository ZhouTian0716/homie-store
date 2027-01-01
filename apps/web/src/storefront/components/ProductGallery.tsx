import { ChevronLeft, ChevronRight, PlayCircleOutlined } from "@mui/icons-material";
import { Box, ButtonBase, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ProductImage } from "../../components/ProductImage";
import { mediaUrl } from "../../lib/productMedia";
import type { GalleryItem } from "../gallery";
import { ZoomableImage } from "./ZoomableImage";

interface ProductGalleryProps {
  media: GalleryItem[];
  /** What is shown first. Later changes are ignored: give the gallery a new key instead. */
  startIndex: number;
  productName: string;
}

/** One picture or video in a large frame, with the others as small frames below. */
export function ProductGallery({ media, startIndex, productName }: ProductGalleryProps) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(startIndex);
  const frames = useRef<HTMLDivElement>(null);
  const shown = media[index];
  const hasOthers = media.length > 1;
  /** After the last one comes the first one again. */
  const move = (step: number) => setIndex((index + step + media.length) % media.length);

  // Scrolls only the row of small frames. scrollIntoView could also move the page.
  useEffect(() => {
    const row = frames.current;
    const frame = row?.children[index];
    if (!row || !frame) return;
    const [outer, inner] = [row.getBoundingClientRect(), frame.getBoundingClientRect()];
    row.scrollLeft += inner.left + inner.width / 2 - (outer.left + outer.width / 2);
  }, [index]);

  const arrows = [
    { label: t("storefront.product.previous"), step: -1, side: "left", Icon: ChevronLeft },
    { label: t("storefront.product.next"), step: 1, side: "right", Icon: ChevronRight },
  ] as const;

  return (
    <Box component="section" aria-label={t("storefront.product.media")}>
      <Box sx={{ position: "relative", border: 1, borderColor: "divider" }}>
        {shown?.type === "video" ? (
          <Box
            // Without a key, the old video keeps playing after moving to another one.
            key={shown.path}
            component="video"
            controls
            playsInline
            preload="metadata"
            src={mediaUrl(shown.path)}
            aria-label={shown.description ?? productName}
            sx={{ display: "block", width: "100%", aspectRatio: "1", bgcolor: "common.black" }}
          />
        ) : shown ? (
          <ZoomableImage
            key={shown.path}
            path={shown.path}
            alt={shown.description ?? productName}
          />
        ) : (
          <ProductImage path={undefined} alt={productName} />
        )}
        {hasOthers &&
          arrows.map(({ label, step, side, Icon }) => (
            <Tooltip key={side} title={label}>
              <IconButton
                aria-label={label}
                onClick={() => move(step)}
                sx={{
                  position: "absolute",
                  top: "50%",
                  [side]: 8,
                  transform: "translateY(-50%)",
                  bgcolor: "background.paper",
                  boxShadow: 1,
                  "&:hover": { bgcolor: "background.default" },
                }}
              >
                <Icon />
              </IconButton>
            </Tooltip>
          ))}
      </Box>

      {hasOthers && (
        <>
          <Typography
            role="status"
            variant="body2"
            sx={{ color: "text.secondary", textAlign: "center", my: 1 }}
          >
            {t("storefront.product.position", { number: index + 1, total: media.length })}
            {shown?.caption && ` – ${shown.caption}`}
          </Typography>
          {/* The padding leaves room for the outline of the chosen frame. */}
          <Stack ref={frames} direction="row" spacing={1} sx={{ overflowX: "auto", p: 0.5 }}>
            {media.map((item, position) => (
              <ButtonBase
                key={item.path}
                aria-label={t("storefront.product.show", { number: position + 1 })}
                aria-current={position === index}
                onClick={() => setIndex(position)}
                sx={{
                  width: 76,
                  height: 76,
                  flexShrink: 0,
                  bgcolor: "action.hover",
                  outline: position === index ? 2 : 1,
                  outlineStyle: "solid",
                  outlineColor: position === index ? "secondary.main" : "divider",
                  "&.Mui-focusVisible": { outlineWidth: 3, outlineColor: "text.primary" },
                }}
              >
                {item.type === "video" ? (
                  <PlayCircleOutlined fontSize="large" />
                ) : (
                  <ProductImage path={item.path} alt="" />
                )}
              </ButtonBase>
            ))}
          </Stack>
        </>
      )}
    </Box>
  );
}
