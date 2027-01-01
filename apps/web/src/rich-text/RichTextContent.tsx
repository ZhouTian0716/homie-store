import type { RichText } from "@homie/shared/schemas/rich-text";
import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import { useMemo } from "react";
import { richTextExtensions } from "./extensions";
import { RichTextBody } from "./RichTextBody";

/** Shows formatted text. It becomes React elements, never raw HTML, so it can't run scripts. */
export function RichTextContent({ content }: { content: RichText }) {
  const body = useMemo(
    () => renderToReactElement({ content, extensions: richTextExtensions }),
    [content]
  );
  return <RichTextBody>{body}</RichTextBody>;
}
