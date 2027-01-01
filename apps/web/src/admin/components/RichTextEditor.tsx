import type { RichText } from "@homie/shared/schemas/rich-text";
import { Alert, Box, LinearProgress, Paper } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { FileHandler } from "@tiptap/extension-file-handler";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import { richTextExtensions } from "../../rich-text/extensions";
import { RichTextBody } from "../../rich-text/RichTextBody";
import { cleanPastedHtml } from "../cleanPastedHtml";
import { UploadError } from "../uploadFile";
import { RichTextToolbar } from "./RichTextToolbar";

interface RichTextEditorProps {
  label: string;
  /** Only read at the start. Give the editor a new `key` to load another text. */
  initialContent: RichText;
  onChange: (content: unknown) => void;
  /** Returns the image's path. */
  uploadImage: (file: File) => Promise<string>;
  /** Lets the form wait: the text must not be saved halfway through an upload. */
  onUploadingChange: (uploading: boolean) => void;
  disabled: boolean;
  /** Of the text area, in pixels. It grows with the text. */
  minHeight?: number;
}

/** A text editor like Word, with images that can be picked, pasted or dropped in. */
export function RichTextEditor({
  label,
  initialContent,
  onChange,
  uploadImage,
  onUploadingChange,
  disabled,
  minHeight = 480,
}: RichTextEditorProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: ({ files }: { files: File[]; position?: number }) =>
      Promise.all(files.map(uploadImage)),
    onMutate: () => onUploadingChange(true),
    onSuccess: (paths, { position }) =>
      editor
        .chain()
        .focus()
        .insertContentAt(
          position ?? editor.state.selection.to,
          paths.map((path) => ({ type: "image", attrs: { path } }))
        )
        .run(),
    onSettled: () => onUploadingChange(false),
  });
  const { mutate: startUpload, isPending: uploading } = upload;

  const editor = useEditor(
    {
      extensions: [
        ...richTextExtensions,
        Placeholder.configure({ placeholder: "Write here, or paste from Word…" }),
        FileHandler.configure({
          onDrop: (_editor, files, position) => startUpload({ files, position }),
          // Word also adds a picture of the copied text. Then only the text is wanted.
          onPaste: (_editor, files, html) => {
            if (!html) startUpload({ files });
          },
        }),
      ],
      content: initialContent,
      editorProps: {
        attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label },
        transformPastedHTML: cleanPastedHtml,
      },
      onUpdate: ({ editor: updated }) => onChange(updated.getJSON()),
    },
    []
  );

  const locked = disabled || uploading;
  // False: this is not a change to the text.
  useEffect(() => editor.setEditable(!locked, false), [editor, locked]);

  return (
    <Paper variant="outlined">
      <Box
        sx={{
          position: "sticky",
          top: { xs: 56, sm: 64 }, // below the top bar
          zIndex: 2, // above the table's column handles
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <RichTextToolbar
          editor={editor}
          disabled={locked}
          onPickImages={() => fileInput.current?.click()}
        />
        {uploading && <LinearProgress aria-label="Uploading images" />}
      </Box>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // so choosing the same file again still works
          if (files.length > 0) startUpload({ files });
        }}
      />
      {upload.isError && (
        <Alert severity="error" onClose={upload.reset}>
          {upload.error instanceof UploadError
            ? upload.error.message
            : "Could not upload the image. Please try again."}
        </Alert>
      )}
      <RichTextBody sx={{ ...editorStyles, "& .ProseMirror": { ...textAreaStyles, minHeight } }}>
        <EditorContent editor={editor} />
      </RichTextBody>
    </Paper>
  );
}

const textAreaStyles = { p: { xs: 2, md: 4 }, outline: "none" };

/** Only for editing: the placeholder, selections and resize handles. */
const editorStyles = {
  "& .ProseMirror > :first-of-type": { mt: 0 },
  "& p.is-editor-empty:first-of-type::before": {
    content: "attr(data-placeholder)",
    float: "left",
    height: 0,
    color: "text.disabled",
    pointerEvents: "none",
  },
  "& .selectedCell": { bgcolor: "action.selected" },
  "& .column-resize-handle": {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: -2,
    width: 4,
    bgcolor: "secondary.main",
    pointerEvents: "none",
  },
  "& .resize-cursor": { cursor: "col-resize" },
  "& .ProseMirror-selectednode img": { outline: 2, outlineColor: "secondary.main" },
  "& [data-resize-handle]": {
    width: 12,
    height: 12,
    bgcolor: "secondary.main",
    opacity: 0,
  },
  "& [data-resize-container]:hover [data-resize-handle], & .ProseMirror-selectednode [data-resize-handle]":
    { opacity: 1 },
  '& [data-resize-handle="bottom-right"], & [data-resize-handle="top-left"]': {
    cursor: "nwse-resize",
  },
  '& [data-resize-handle="bottom-left"], & [data-resize-handle="top-right"]': {
    cursor: "nesw-resize",
  },
};
