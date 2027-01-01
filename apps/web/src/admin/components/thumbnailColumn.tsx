import type { Media } from "@homie/shared/schemas/product";
import BrokenImageOutlined from "@mui/icons-material/BrokenImageOutlined";
import { Avatar } from "@mui/material";
import type { MRT_ColumnDef } from "material-react-table";
import { mediaUrl } from "../../lib/productMedia";

/** A small cover picture, for any table whose rows have `media`. */
export const thumbnailColumn = <Row extends { media?: Media[] }>(): MRT_ColumnDef<Row> => ({
  id: "thumbnail",
  header: "Thumbnail",
  size: 80,
  columnDefType: "display", // no sorting, filtering or search
  // Blank without a cover, or if the cover is a video.
  Cell: ({ row: { original } }) => {
    const cover = original.media?.find(({ isCover }) => isCover);
    if (cover?.type !== "image") return null;
    return (
      // The next column says what the row is, so screen readers can skip the picture.
      <Avatar variant="rounded" src={mediaUrl(cover.path)} alt="" sx={{ width: 32, height: 32 }}>
        {/* Shown if the picture fails to load. */}
        <BrokenImageOutlined fontSize="small" />
      </Avatar>
    );
  },
});
