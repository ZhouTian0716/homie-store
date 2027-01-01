import { richTextColors, richTextFonts, richTextSizes } from "@homie/shared/schemas/rich-text";

const allowedStyles: Record<string, readonly string[]> = {
  "font-family": richTextFonts,
  "font-size": richTextSizes,
  color: richTextColors,
};

/**
 * Word and other websites add their own fonts, sizes and colours. Keeps only the ones the toolbar
 * offers, so pasted text matches the site and stays readable in dark mode. Also turns level 1
 * headings into level 2, because the policy's title is level 1.
 */
export function cleanPastedHtml(html: string) {
  const { body } = new DOMParser().parseFromString(
    html.replace(/<(\/?)h1\b/gi, "<$1h2"),
    "text/html"
  );
  for (const element of body.querySelectorAll<HTMLElement>("[style]")) {
    const { style } = element;
    for (const [name, allowed] of Object.entries(allowedStyles)) {
      if (!allowed.includes(style.getPropertyValue(name))) style.removeProperty(name);
    }
    if (style.length === 0) element.removeAttribute("style");
  }
  return body.innerHTML;
}
