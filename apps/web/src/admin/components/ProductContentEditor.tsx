import type { AdminProductContent, ProductContentInput } from "@homie/shared/schemas/product";
import type { RichText } from "@homie/shared/schemas/rich-text";
import {
  Alert,
  Box,
  Checkbox,
  FormControlLabel,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { FieldErrors } from "react-hook-form";
import { trpcClient } from "../../lib/trpc";
import { uploadRichTextImage } from "../uploadRichTextImage";
import { PublishStatus } from "./PublishStatus";
import { RichTextEditor } from "./RichTextEditor";

type Language = keyof ProductContentInput;

const languages = [
  { id: "en", label: "English" },
  { id: "zh-CN", label: "Chinese" },
] as const;

interface ProductContentEditorProps {
  productId: string;
  /** As it is stored. */
  saved: AdminProductContent;
  /** As it is in the form. */
  value: ProductContentInput;
  onChange: (value: ProductContentInput) => void;
  onUploadingChange: (uploading: boolean) => void;
  errors?: FieldErrors<ProductContentInput>;
  disabled: boolean;
}

/** The long, formatted introduction of a product. Each language has its own tab and its own draft. */
export function ProductContentEditor({
  productId,
  saved,
  value,
  onChange,
  onUploadingChange,
  errors,
  disabled,
}: ProductContentEditorProps) {
  const [shown, setShown] = useState<string>("en");
  const [edited, setEdited] = useState({ en: false, "zh-CN": false });
  const change = (language: Language, edit: Partial<ProductContentInput[Language]>) =>
    onChange({ ...value, [language]: { ...value[language], ...edit } });
  const uploadImage = (file: File) =>
    uploadRichTextImage(file, (input) =>
      trpcClient.admin.products.createContentImageUpload.mutate({ productId, ...input })
    );

  const tabs = languages.map((language) => {
    const { updatedAt, publishedAt } = saved[language.id];
    const changed = edited[language.id];
    return {
      ...language,
      status: { changed, updatedAt, publishedAt },
      canPublish: changed || updatedAt !== publishedAt,
    };
  });

  return (
    <Stack spacing={2} component="section" aria-label="Content">
      <div>
        <Typography variant="subtitle1" component="h3">
          Content
        </Typography>
        <Typography variant="body2" color="text.secondary">
          The full introduction, for the product&apos;s own page. Saved as a draft until you publish
          it.
        </Typography>
      </div>
      <Tabs
        value={shown}
        onChange={(_event, language: string) => setShown(language)}
        aria-label="Content language"
        // The primary colour is too pale to read on a light page.
        textColor="inherit"
        indicatorColor="secondary"
      >
        {tabs.map(({ id, label, status }) => (
          <Tab
            key={id}
            id={`content-tab-${id}`}
            value={id}
            label={label}
            icon={<PublishStatus {...status} />}
            iconPosition="end"
            sx={{ gap: 1, minHeight: 48 }}
          />
        ))}
      </Tabs>
      {tabs.map(({ id, label, canPublish }) => (
        // Hidden rather than removed, so switching keeps the undo history and running uploads.
        <Box key={id} role="tabpanel" aria-labelledby={`content-tab-${id}`} hidden={shown !== id}>
          <RichTextEditor
            label={`${label} content`}
            initialContent={saved[id].text}
            onChange={(text) => {
              setEdited((current) => ({ ...current, [id]: true }));
              change(id, { text: text as RichText });
            }}
            uploadImage={uploadImage}
            onUploadingChange={onUploadingChange}
            disabled={disabled}
            minHeight={320}
          />
          <FormControlLabel
            sx={{ mt: 1 }}
            label={`Publish the ${label} content when I confirm`}
            disabled={disabled || !canPublish}
            control={
              <Checkbox
                color="secondary"
                checked={value[id].publish}
                onChange={(_event, publish) => change(id, { publish })}
              />
            }
          />
        </Box>
      ))}
      {languages.map(
        ({ id, label }) =>
          errors?.[id] && (
            <Alert key={id} severity="error">
              The {label} content can&apos;t be saved. It is too long, or has something the editor
              does not support.
            </Alert>
          )
      )}
    </Stack>
  );
}
