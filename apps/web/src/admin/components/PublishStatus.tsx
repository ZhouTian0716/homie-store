import { Chip } from "@mui/material";

interface PublishStatusProps {
  /** There are changes that are not saved yet. */
  changed: boolean;
  /** When the draft was last saved. Null: never. */
  updatedAt: string | null;
  /** When it was last published. Null: never. Publishing also saves, so then both are the same. */
  publishedAt: string | null;
}

/** Whether shoppers see the latest text of something with a draft. */
export function PublishStatus({ changed, updatedAt, publishedAt }: PublishStatusProps) {
  if (changed) return <Chip size="small" color="warning" label="Unsaved changes" />;
  if (!updatedAt) return <Chip size="small" label="Empty" />;
  if (!publishedAt) return <Chip size="small" label="Not published" />;
  if (publishedAt !== updatedAt) {
    return <Chip size="small" color="info" label="Draft not published" />;
  }
  return <Chip size="small" color="success" label="Published" />;
}
