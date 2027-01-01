import type { Media } from "@homie/shared/schemas/product";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Radio from "@mui/material/Radio";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useMutation } from "@tanstack/react-query";
import type { FieldErrors } from "react-hook-form";
import { mediaUrl } from "../../lib/productMedia";
import { UploadError } from "../uploadFile";
import { acceptedMedia, uploadProductMedia } from "../uploadProductMedia";

interface MediaEditorProps {
  productId: string;
  media: Media[];
  onChange: (media: Media[]) => void;
  /** Lets the form wait: the list must not be saved halfway through an upload. */
  onUploadingChange: (uploading: boolean) => void;
  errors?: FieldErrors<{ media: Media[] }>["media"];
}

/** Adds, replaces, describes and removes the pictures and videos of a product or variant. */
export function MediaEditor({
  productId,
  media,
  onChange,
  onUploadingChange,
  errors,
}: MediaEditorProps) {
  // `replacing` is the path of the item that gets the new file. Without it, the files are added.
  const upload = useMutation({
    mutationFn: ({ files }: { files: File[]; replacing?: string }) =>
      Promise.all(files.map((file) => uploadProductMedia(productId, file))),
    onMutate: () => onUploadingChange(true),
    onSuccess: (uploaded, { replacing }) =>
      onChange(
        withCover(
          replacing
            ? media.map((item) => (item.path === replacing ? { ...item, ...uploaded[0] } : item))
            : [...media, ...uploaded.map((file) => ({ ...file, isCover: false }))]
        )
      ),
    onSettled: () => onUploadingChange(false),
  });
  const busy = upload.isPending;
  const change = (path: string, edit: Partial<Media>) =>
    onChange(media.map((item) => (item.path === path ? { ...item, ...edit } : item)));

  return (
    <Stack spacing={2} component="section" aria-label="Pictures and videos">
      <Typography variant="subtitle1" component="h3">
        Pictures and videos
      </Typography>
      {upload.isError && (
        <Alert severity="error">
          {upload.error instanceof UploadError
            ? upload.error.message
            : "The upload failed. Please try again."}
        </Alert>
      )}
      {media.map((item, index) => {
        // The only thing that can be wrong: a Chinese description without an English one.
        const missingEnglish = Boolean(errors?.[index]?.description);
        const label = `${item.type === "image" ? "Picture" : "Video"} ${index + 1}`;
        return (
          <Paper key={item.path} variant="outlined" role="group" aria-label={label} sx={{ p: 2 }}>
            <Stack direction="row" spacing={2}>
              <Preview item={item} label={label} />
              <Stack spacing={1} sx={{ flexGrow: 1 }}>
                <TextField
                  size="small"
                  label="Description"
                  value={item.description?.en ?? ""}
                  disabled={busy}
                  error={missingEnglish}
                  helperText={missingEnglish && "Needed if there is a Chinese one"}
                  onChange={(event) =>
                    change(item.path, { description: describe(item, { en: event.target.value }) })
                  }
                />
                <TextField
                  size="small"
                  label="Chinese description"
                  value={item.description?.["zh-CN"] ?? ""}
                  disabled={busy}
                  onChange={(event) =>
                    change(item.path, {
                      description: describe(item, { "zh-CN": event.target.value || undefined }),
                    })
                  }
                />
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <FormControlLabel
                    control={<Radio size="small" checked={item.isCover} disabled={busy} />}
                    label="Cover"
                    onChange={() =>
                      onChange(media.map((other) => ({ ...other, isCover: other === item })))
                    }
                  />
                  <Box sx={{ flexGrow: 1 }} />
                  <FileButton
                    label="Replace"
                    disabled={busy}
                    onPick={(files) => upload.mutate({ files, replacing: item.path })}
                  />
                  <Button
                    size="small"
                    color="error"
                    disabled={busy}
                    onClick={() => onChange(withCover(media.filter((other) => other !== item)))}
                  >
                    Remove
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </Paper>
        );
      })}
      <Box>
        <FileButton
          label={busy ? "Uploading…" : "Add pictures or videos"}
          multiple
          disabled={busy}
          onPick={(files) => upload.mutate({ files })}
        />
      </Box>
    </Stack>
  );
}

/** Makes the first item the cover if there is none, for example after removing it. */
const withCover = (media: Media[]) =>
  media.some(({ isCover }) => isCover)
    ? media
    : media.map((item, index) => ({ ...item, isCover: index === 0 }));

/** The description with a change, or none at all once every language is empty. */
function describe({ description }: Media, change: Partial<NonNullable<Media["description"]>>) {
  const next = { en: "", ...description, ...change };
  return Object.values(next).some(Boolean) ? next : undefined;
}

function Preview({ item, label }: { item: Media; label: string }) {
  const media = {
    src: mediaUrl(item.path),
    sx: { width: 120, height: 120, objectFit: "cover", bgcolor: "action.hover", flexShrink: 0 },
  };
  return item.type === "image" ? (
    <Box component="img" alt={item.description?.en ?? label} {...media} />
  ) : (
    <Box component="video" controls preload="metadata" aria-label={label} {...media} />
  );
}

interface FileButtonProps {
  label: string;
  multiple?: boolean;
  disabled: boolean;
  onPick: (files: File[]) => void;
}

function FileButton({ label, multiple = false, disabled, onPick }: FileButtonProps) {
  return (
    <Button component="label" size="small" variant="outlined" color="inherit" disabled={disabled}>
      {label}
      <input
        type="file"
        accept={acceptedMedia}
        multiple={multiple}
        hidden
        disabled={disabled}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // so choosing the same file again still works
          if (files.length > 0) onPick(files);
        }}
      />
    </Button>
  );
}
