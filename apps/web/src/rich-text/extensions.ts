import { linkHrefSchema } from "@homie/shared/schemas/rich-text";
import { Image } from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { StarterKit } from "@tiptap/starter-kit";
import { mediaUrl } from "../lib/productMedia";

/** Stores the image's path in our bucket. Images from other websites are left out when pasting. */
const StoredImage = Image.extend({
  addAttributes() {
    return {
      path: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-path"),
        renderHTML: ({ path }) => ({ "data-path": path, src: mediaUrl(path) }),
      },
      alt: { default: "" },
      width: { default: null },
      height: { default: null },
    };
  },
  parseHTML: () => [{ tag: "img[data-path]" }],
  addInputRules: () => [], // typing ![](address) would add an image from another website
});

/**
 * What formatted text can contain. The editor and the public pages both use this list, so text
 * looks the same in both. The API checks the same things in shared/schemas/rich-text.ts.
 */
export const richTextExtensions = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    code: false,
    codeBlock: false,
    link: {
      openOnClick: false,
      defaultProtocol: "https",
      isAllowedUri: (href) => linkHrefSchema.safeParse(href).success,
    },
  }),
  // Includes the font family, font size and colour extensions.
  TextStyleKit.configure({ backgroundColor: false, lineHeight: false }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TableKit.configure({ table: { resizable: true, renderWrapper: true } }),
  StoredImage.configure({ resize: { enabled: true, alwaysPreserveAspectRatio: true } }),
];
