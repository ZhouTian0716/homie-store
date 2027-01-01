import {
  linkHrefSchema,
  richTextColors,
  richTextFonts,
  richTextSizes,
} from "@homie/shared/schemas/rich-text";
import {
  AddPhotoAlternateOutlined,
  FormatAlignCenterOutlined,
  FormatAlignLeftOutlined,
  FormatAlignRightOutlined,
  FormatBoldOutlined,
  FormatClearOutlined,
  FormatItalicOutlined,
  FormatListBulletedOutlined,
  FormatListNumberedOutlined,
  FormatQuoteOutlined,
  FormatStrikethroughOutlined,
  FormatUnderlinedOutlined,
  HorizontalRuleOutlined,
  LinkOutlined,
  RedoOutlined,
  TableChartOutlined,
  UndoOutlined,
  type SvgIconComponent,
} from "@mui/icons-material";
import { Box, Button, IconButton, MenuItem, TextField, Tooltip } from "@mui/material";
import { useEditorState, type ChainedCommands, type Editor } from "@tiptap/react";
import { useState, type ReactNode } from "react";
import { TextPrompt, type TextPromptProps } from "./TextPrompt";

interface Action {
  label: string;
  Icon: SvgIconComponent;
  run: (chain: ChainedCommands) => ChainedCommands;
  /** For actions that are on or off at the cursor. */
  isActive?: (editor: Editor) => boolean;
}

// To add a button, add it to one of these groups.
const actionGroups: Action[][] = [
  [
    { label: "Undo", Icon: UndoOutlined, run: (chain) => chain.undo() },
    { label: "Redo", Icon: RedoOutlined, run: (chain) => chain.redo() },
  ],
  [
    {
      label: "Bold",
      Icon: FormatBoldOutlined,
      run: (chain) => chain.toggleBold(),
      isActive: (editor) => editor.isActive("bold"),
    },
    {
      label: "Italic",
      Icon: FormatItalicOutlined,
      run: (chain) => chain.toggleItalic(),
      isActive: (editor) => editor.isActive("italic"),
    },
    {
      label: "Underline",
      Icon: FormatUnderlinedOutlined,
      run: (chain) => chain.toggleUnderline(),
      isActive: (editor) => editor.isActive("underline"),
    },
    {
      label: "Strikethrough",
      Icon: FormatStrikethroughOutlined,
      run: (chain) => chain.toggleStrike(),
      isActive: (editor) => editor.isActive("strike"),
    },
    {
      label: "Clear formatting",
      Icon: FormatClearOutlined,
      run: (chain) => chain.unsetAllMarks().clearNodes(),
    },
  ],
  [
    {
      label: "Align left",
      Icon: FormatAlignLeftOutlined,
      run: (chain) => chain.unsetTextAlign(),
    },
    {
      label: "Align centre",
      Icon: FormatAlignCenterOutlined,
      run: (chain) => chain.toggleTextAlign("center"),
      isActive: (editor) => editor.isActive({ textAlign: "center" }),
    },
    {
      label: "Align right",
      Icon: FormatAlignRightOutlined,
      run: (chain) => chain.toggleTextAlign("right"),
      isActive: (editor) => editor.isActive({ textAlign: "right" }),
    },
  ],
  [
    {
      label: "Bullet list",
      Icon: FormatListBulletedOutlined,
      run: (chain) => chain.toggleBulletList(),
      isActive: (editor) => editor.isActive("bulletList"),
    },
    {
      label: "Numbered list",
      Icon: FormatListNumberedOutlined,
      run: (chain) => chain.toggleOrderedList(),
      isActive: (editor) => editor.isActive("orderedList"),
    },
    {
      label: "Quote",
      Icon: FormatQuoteOutlined,
      run: (chain) => chain.toggleBlockquote(),
      isActive: (editor) => editor.isActive("blockquote"),
    },
    {
      label: "Divider line",
      Icon: HorizontalRuleOutlined,
      run: (chain) => chain.setHorizontalRule(),
    },
    {
      label: "Insert table",
      Icon: TableChartOutlined,
      // After the selection: otherwise the table would replace a selected image or text.
      run: (chain) =>
        chain
          .command(({ state, commands }) => commands.setTextSelection(state.selection.to))
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true }),
    },
  ],
];

/** Shown while the cursor is in a table. */
const tableActions: Omit<Action, "Icon">[] = [
  { label: "Add row", run: (chain) => chain.addRowAfter() },
  { label: "Add column", run: (chain) => chain.addColumnAfter() },
  { label: "Delete row", run: (chain) => chain.deleteRow() },
  { label: "Delete column", run: (chain) => chain.deleteColumn() },
  { label: "Merge or split cells", run: (chain) => chain.mergeOrSplit() },
  { label: "Header row", run: (chain) => chain.toggleHeaderRow() },
  { label: "Delete table", run: (chain) => chain.deleteTable() },
];

const headingLevels = [2, 3, 4] as const;
const fontLabels = { serif: "Serif", monospace: "Typewriter" };
const sizeLabels = { "14px": "Small", "18px": "Large", "22px": "Extra large" };
const colorLabels = {
  gray: "Grey",
  crimson: "Red",
  darkgoldenrod: "Gold",
  seagreen: "Green",
  royalblue: "Blue",
};

const readState = ({ editor }: { editor: Editor }) => {
  const { fontFamily, fontSize, color } = editor.getAttributes("textStyle");
  return {
    active: actionGroups
      .flat()
      .filter(({ isActive }) => isActive?.(editor))
      .map(({ label }) => label),
    level: headingLevels.find((level) => editor.isActive("heading", { level })) ?? "",
    fontFamily: String(fontFamily ?? ""),
    fontSize: String(fontSize ?? ""),
    color: String(color ?? ""),
    isLink: editor.isActive("link"),
    isImage: editor.isActive("image"),
    isTable: editor.isActive("table"),
  };
};

interface RichTextToolbarProps {
  editor: Editor;
  disabled: boolean;
  onPickImages: () => void;
}

export function RichTextToolbar({ editor, disabled, onPickImages }: RichTextToolbarProps) {
  const state = useEditorState({ editor, selector: readState });
  const [prompt, setPrompt] = useState<Omit<TextPromptProps, "onClose">>();
  const chain = () => editor.chain().focus();

  const askForLink = () =>
    setPrompt({
      title: "Link",
      label: "Web address (leave empty to remove the link)",
      initialValue: String(editor.getAttributes("link").href ?? "https://"),
      maxLength: 2000,
      validate: (href) =>
        !href || linkHrefSchema.safeParse(href).success
          ? undefined
          : "Start with https://, mailto:, tel: or /",
      onSubmit: (href) => {
        const link = chain().extendMarkRange("link");
        if (!href) link.unsetLink().run();
        else if (editor.state.selection.empty && !state.isLink) {
          // Nothing is selected, so the address is also the text.
          link
            .insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] })
            .run();
        } else link.setLink({ href }).run();
      },
    });

  const askForDescription = () =>
    setPrompt({
      title: "Image description",
      label: "What the image shows, for people who can't see it",
      initialValue: String(editor.getAttributes("image").alt ?? ""),
      maxLength: 300,
      onSubmit: (alt) => chain().updateAttributes("image", { alt }).run(),
    });

  return (
    <Box role="toolbar" aria-label="Formatting">
      <Row>
        <StyleSelect
          label="Paragraph style"
          value={String(state.level)}
          disabled={disabled}
          onChange={(value) => {
            const level = headingLevels.find((item) => String(item) === value);
            if (level) chain().setHeading({ level }).run();
            else chain().setParagraph().run();
          }}
          emptyLabel="Normal text"
          options={headingLevels.map((level) => [String(level), `Heading ${level - 1}`])}
        />
        <StyleSelect
          label="Font"
          value={state.fontFamily}
          disabled={disabled}
          onChange={(font) =>
            (font ? chain().setFontFamily(font) : chain().unsetFontFamily()).run()
          }
          emptyLabel="Default font"
          options={richTextFonts.map((font) => [font, fontLabels[font]])}
        />
        <StyleSelect
          label="Text size"
          value={state.fontSize}
          disabled={disabled}
          onChange={(size) => (size ? chain().setFontSize(size) : chain().unsetFontSize()).run()}
          emptyLabel="Normal size"
          options={richTextSizes.map((size) => [size, sizeLabels[size]])}
        />
        <StyleSelect
          label="Text colour"
          value={state.color}
          disabled={disabled}
          onChange={(color) => (color ? chain().setColor(color) : chain().unsetColor()).run()}
          emptyLabel="Default colour"
          options={richTextColors.map((color) => [color, colorLabels[color]])}
        />
      </Row>
      <Row>
        {actionGroups.map((actions) => (
          <Box key={actions[0]?.label} sx={{ display: "flex" }}>
            {actions.map(({ label, Icon, run, isActive }) => (
              <ToolbarButton
                key={label}
                label={label}
                Icon={Icon}
                disabled={disabled}
                active={isActive && state.active.includes(label)}
                onClick={() => run(chain()).run()}
              />
            ))}
          </Box>
        ))}
        <Box sx={{ display: "flex" }}>
          <ToolbarButton
            label="Link"
            Icon={LinkOutlined}
            disabled={disabled}
            active={state.isLink}
            onClick={askForLink}
          />
          <ToolbarButton
            label="Insert images"
            Icon={AddPhotoAlternateOutlined}
            disabled={disabled}
            onClick={onPickImages}
          />
        </Box>
      </Row>
      {(state.isTable || state.isImage) && (
        <Row>
          {state.isTable &&
            tableActions.map(({ label, run }) => (
              <Button
                key={label}
                size="small"
                color="inherit"
                disabled={disabled}
                onClick={() => run(chain()).run()}
                sx={{ px: 1 }}
              >
                {label}
              </Button>
            ))}
          {state.isImage && (
            <Button
              size="small"
              color="inherit"
              disabled={disabled}
              onClick={askForDescription}
              sx={{ px: 1 }}
            >
              Image description
            </Button>
          )}
        </Row>
      )}
      {prompt && <TextPrompt {...prompt} onClose={() => setPrompt(undefined)} />}
    </Box>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, px: 1, py: 0.5 }}>
      {children}
    </Box>
  );
}

interface ToolbarButtonProps {
  label: string;
  Icon: SvgIconComponent;
  disabled: boolean;
  active?: boolean;
  onClick: () => void;
}

function ToolbarButton({ label, Icon, disabled, active, onClick }: ToolbarButtonProps) {
  return (
    <Tooltip title={label}>
      {/* A disabled button has no mouse events, so the tooltip needs the span. */}
      <span>
        <IconButton
          aria-label={label}
          aria-pressed={active}
          size="small"
          disabled={disabled}
          onClick={onClick}
          sx={{ borderRadius: 1, ...(active && { bgcolor: "action.selected" }) }}
        >
          <Icon fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
  );
}

interface StyleSelectProps {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  /** The choice that removes the style. */
  emptyLabel: string;
  options: [value: string, label: string][];
}

function StyleSelect({ label, value, disabled, onChange, emptyLabel, options }: StyleSelectProps) {
  return (
    <TextField
      select
      size="small"
      variant="standard"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        htmlInput: { "aria-label": label },
        select: {
          displayEmpty: true,
          // The editor takes the focus back itself.
          MenuProps: { disableRestoreFocus: true },
        },
      }}
      sx={{ minWidth: 120, mx: 1 }}
    >
      <MenuItem value="">{emptyLabel}</MenuItem>
      {options.map(([option, optionLabel]) => (
        <MenuItem key={option} value={option}>
          {optionLabel}
        </MenuItem>
      ))}
    </TextField>
  );
}
