---
paths:
  - "apps/web/**/*.{ts,tsx}"
---

# Frontend

## MUI imports

Import MUI components together from `@mui/material`, not one by one from their own paths.

```tsx
// Good
import { Box, Button } from "@mui/material";

// Bad
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
```

## Custom icons

Use `@mui/icons-material` when it has the icon. When it doesn't, or for brand logos (e.g. social media), make a custom MUI icon in `apps/web/src/custom-icons/`:

1. Download the SVG from a source whose licence allows our use, e.g. [Simple Icons](https://simpleicons.org) for brand logos. Check that it holds only shapes (no scripts or outside links).
2. Wrap its `<path>` with MUI's `createSvgIcon`, one icon per file, named `<Name>Icon.tsx`. The default `viewBox` is `0 0 24 24`; for any other size, pass a full `<svg viewBox="...">` instead of the path.
3. Leave out fixed colours, so the icon follows `color` and works in light and dark mode.
4. Export it from `custom-icons/index.ts` and import it from there.

```tsx
// custom-icons/InstagramIcon.tsx
import { createSvgIcon } from "@mui/material";

export const InstagramIcon = createSvgIcon(<path d="..." />, "Instagram");

// Usage
import { InstagramIcon } from "../custom-icons";
```

An icon used alone as a button or link needs a translated `aria-label` and a `Tooltip`.

## Global state (Redux)

Before adding or changing Redux state, read `apps/web/src/state/global-state-guide.md`. It says what belongs in Redux and how to add it. Update the guide in the same change, including its status and "Changes" table. All Redux docs go there.
