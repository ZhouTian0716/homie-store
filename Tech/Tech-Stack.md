# Tech Stack & Architecture — Stage 1

> Status: **Stage 1 started.** Round 1 (monorepo, CI, web shell, CDK web hosting) is built and deployed to `dev`; see §8. Goes with [Business-Plan.md](../Business/Business-Plan.md).
> Last updated: 2027-01-01 (cart stays in the browser, D23; quote requests on hold, retail first). Before that, 2026-12-25 (tRPC for our own API; MVP on free AWS addresses; AU + CN; requests; private suppliers; configurable business details; search, facets, pricing modes, sign-in to submit)

---

## 1. Summary

- [x] **Language:** TypeScript everywhere. One language across web, API, infra and shared types
- [x] **Package manager:** pnpm 12 (workspaces), run through Corepack. One monorepo. pnpm's supply-chain defaults stay on: new releases wait a day, and install scripts run only for packages listed in `allowBuilds`
- [x] **Frontend:** React 18.3 + Vite 8 + MUI 9. SPA; React Router 7 (v8 needs React 19); TanStack Query + tRPC client for API calls; light/dark mode via MUI colour schemes
- [x] **Internationalisation:** react-i18next + built-in `Intl` APIs + MUI locale packs. en-AU, zh-CN (en-US ready, market off)
- [x] **Auth:** AWS Cognito. User pool, `admin` group; Amplify Auth (v6, modular) on the client
- [x] **API:** tRPC 11 inside Express, on AWS Lambda. Behind API Gateway (HTTP API). tRPC for our own web app; REST for webhooks, health checks and outside callers. Cognito tokens are checked in the API (§3.2)
- [ ] **Database:** DynamoDB. Single-table design, on-demand billing
- [x] **Media:** S3 + CloudFront. Presigned uploads from the admin UI
- [x] **Web hosting:** S3 + CloudFront. One distribution per storefront subdomain
- [ ] **DNS / TLS:** Route 53 + ACM (after the MVP review). MVP uses the free AWS addresses (`*.cloudfront.net`, `*.execute-api...amazonaws.com`) with AWS's own TLS. Custom domain added later by config (Business Plan Q15)
- [x] **Infrastructure as code:** AWS CDK v2 (TypeScript). All resources in this repo
- [ ] **Events (for later stages):** EventBridge custom bus. Lets payments/comms/delivery plug in later
- [ ] **Payments (Stage 2, designed now):** Stripe (AU; US later), WeChat Pay + Alipay (CN). Behind one `PaymentProvider` interface
- [ ] **CI/CD:** GitHub Actions + AWS OIDC. No long-lived AWS keys in GitHub
- [ ] **Validation:** Zod 4. Each schema is written once in `packages/shared` and used by the forms, the API and the TypeScript types
- [x] **Testing:** Playwright for everything. Unit tests next to the code (no browser); end-to-end tests in `e2e/` against the real web app and API
- [x] **Lint/format:** ESLint 10 (flat config) + typescript-eslint + Prettier. TypeScript is pinned to **6.0.x**: typescript-eslint does not support TS 7 yet
- [x] **Runtime:** Node.js 22.x (Lambda `nodejs22.x`; `.nvmrc` locally and in CI). Move to the next LTS when Lambda supports it
- [x] **Region:** ap-southeast-2 (Sydney). ACM certs for CloudFront in `us-east-1`

---

## 2. Repository layout (pnpm monorepo)

```
homie-store/
├── apps/
│   ├── web/                 # React 18 + Vite + MUI (storefront + /admin-portal)
│   │   └── src/locales/     # en/ (all English), zh-CN/; add en-AU/ or en-US/ only where wording differs
│   ├── api/                 # Express app (runs locally AND on Lambda)
│   └── landing/             # (Stage 5) Next.js marketing site, uses the same API
├── packages/
│   ├── shared/              # Zod schemas, TS types, market & locale constants
│   └── config/              # Shared tsconfig presets (ESLint and Prettier config live at the repo root)
├── infra/                   # AWS CDK app (stacks per concern)
├── docs/                    # Planning markdown (ADRs, data model, wireframes)
├── .github/workflows/       # CI + deploy
├── pnpm-workspace.yaml
├── Business/Business-Plan.md
└── Tech/Tech-Stack.md
```

Why a monorepo: API and web share one copy of the types and validation, CDK can build and deploy both, and the future Next.js landing site can reuse the same shared package.

---

## 3. Architecture

```
   jewellery.<domain> (MVP: d…cloudfront.net)   api.<domain> (MVP: …execute-api)   media.<domain> (MVP: d…cloudfront.net)
                     │                              │                          │
              CloudFront (web)              API Gateway (HTTP API)      CloudFront (media)
                     │                               │                         │
               S3 (web build)                        │                    S3 (media)
                                              Lambda: Express+tRPC ──presigned PUT──┘
                                                │            │
                                           DynamoDB     EventBridge bus ──► (Stage 2+: payments,
                                          (one table)                          emails, delivery)
                     Cognito User Pool ◄── web sign-in (Amplify Auth)

   Stage 2: Stripe / WeChat Pay / Alipay ──webhooks──► api.<domain>/v1/webhooks/:provider
```

### 3.1 Storefronts and markets: the two "context" dimensions

Every request is handled in the context of a **store** (what is sold) and a **market** (where, in what currency/language):

| Dimension | Examples | Comes from | Controls |
| --- | --- | --- | --- |
| **Store** | `jewellery`, later `pets` | Subdomain once a real domain exists (`jewellery.<domain>`). On the free AWS address (MVP) each `StoreSite` build carries its store ID in its runtime config | Categories, products, branding/theme, buying options, business details |
| **Market** | `AU`, `US`, `CN` | URL path prefix (`/en-au/...`, see §3.6) | Currency, prices, availability, tax display, payment providers |
| **Locale** | `en-AU`, `en-US`, `zh-CN` | URL path prefix | UI text, product translations, number/date formats |

The web app sends these on each API call as headers: `X-Store-Id`, `X-Market`, `Accept-Language`. The API checks them against store/market config and returns localised, market-priced data.

#### Category-agnostic design

- A **Store** record holds the storefront's name, subdomain, theme/branding config, enabled markets, **buying options** and **business details**:

  ```jsonc
  "buyingOptions": {                  // per market, each switchable (Business Plan Q12, Q18, Q22)
    "AU": { "cart": true, "quote": true,  "customDesign": true },
    "CN": { "cart": true, "quote": true,  "customDesign": true }   // all on for the MVP; any can be turned off per market
  },
  "business": {                       // all optional; footer/legal pages show "to be confirmed" when empty (Q17, Q19)
    "legalName": null, "tradingName": "homie-store", "owners": [],
    "registration": null,             // e.g. { "type": "ABN" | "USCC" | "HK-BR", "number": "..." }: any country
    "taxId": null, "address": null, "email": null
  },
  "demoMode": true                    // shows the "Demo: sample products" notice
  ```
- **Category attributes:** each category lists the attributes its products use (e.g. Rings: `metal`, `gemstone`, `ringSize`; later pets Food: `species`, `weightKg`). Products store values in a flexible `attributes` map that the API validates against the category. Attribute labels and option values are translatable.
- **One API and one table for all stores.** A new storefront needs data plus one CDK `StoreSite` construct instance.

**Market config** (stored as data, cached in the API, mirrored as types in `packages/shared`):

```ts
// example shape
{
  marketId: "CN",
  enabled: true,                    // MVP: AU and CN on, US off (Business Plan Q20)
  currency: "CNY",
  locales: ["zh-CN"], defaultLocale: "zh-CN",
  taxDisplay: "inclusive",          // AU: inclusive (GST), US: exclusive
  paymentProviders: ["wechatpay", "alipay"],   // AU/US: ["stripe"]
  pricing: {                        // Business Plan Q11: both modes
    mode: "converted",              // "manual" | "converted"
    baseCurrency: "AUD",            // products' base price currency
    rate: 4.62,                     // admin-set (1 AUD = 4.62 CNY); stored as a decimal string in practice
    rounding: { step: 1000, endWith: -100 },   // in minor units: round up to ¥10, then end in 9 (e.g. ¥5,999)
    rateUpdatedAt: "2026-12-22T00:00:00Z"
  },
  // later: shippingZones, legal page links, analytics provider
}
```

### 3.2 API (Express on Lambda)

- Uses `@codegenie/serverless-express` (the maintained successor of `@vendia/serverless-express`) to wrap the Express app. The **same app** runs locally with `pnpm dev` (plain Node) and on Lambda.
- **tRPC first (D17):** the web app calls the API through tRPC, mounted in Express at `/v1/trpc`. Inputs and outputs are checked with Zod schemas from `packages/shared`, and the web app gets its types from the API's `AppRouter` type, so nothing is declared twice.
- **REST only where tRPC doesn't fit:** payment webhooks, health checks, and callers that aren't our own TypeScript code. See [Notes/1.md](Notes/1.md) for when to use which.
- **Organised by module:** each business area is self-contained, with its own tRPC router (plus REST routes if needed), service and repository:
  ```
  apps/api/src/modules/
    stores/  markets/  categories/  products/  search/  media/  cart/  customers/  requests/  suppliers/
    # later: orders/  payments/  notifications/  shipping/  tax/
  ```
- **Layers inside each module:** `trpc` or `routes` (input/output checked with Zod) → `service` (business rules) → `repository` (DynamoDB). Only repositories touch DynamoDB.
- **Request context middleware** resolves `store`, `market` and `locale` once per request and puts them on `req.ctx`. Services use them and never read headers directly.
- **Localised responses:** public catalogue endpoints return product text in the requested locale (falling back to the store's default language) and the price for the requested market only. Admin endpoints return all translations and all market prices.
- **Domain events:** services publish events to EventBridge (`customer.registered`, `product.published`, `quote.requested`). Nothing subscribes in Stage 1.
- **Auth:** the API verifies the Cognito JWT itself (signature, expiry, issuer, client) and puts the user in the tRPC context. Three procedure types enforce access: `publicProcedure`, `customerProcedure` and `adminProcedure` (checks `cognito:groups`). API Gateway can't do this per route, because all tRPC calls share one path and one batched request can mix public and signed-in calls.
- **Errors:** a consistent JSON error shape `{ error: { code, message, details? } }`, where `code` is stable so the web app can show a translated message. That is the REST shape. tRPC errors use tRPC's own shape, with a `code` and, for invalid input, `fieldErrors`. Unexpected errors always return a generic message.
- **Versioning:** `/v1/...` prefix, for both tRPC (`/v1/trpc`) and REST.

#### Stage 1 procedures (draft)

A **query** reads data, a **mutation** changes it. All are called through tRPC.

| Type | Procedure | Auth | Purpose |
| --- | --- | --- | --- |
| query | `stores.get` | public | Store config (branding, enabled markets) |
| query | `markets.list` | public | Enabled markets with currency and locales |
| query | `categories.tree` | public | Category tree (localised) |
| query | `products.list` (category, sort, cursor, filters such as metal and colour, price range) | public | Product listing for the market (paginated, localised), with **multi-option filters** and **facet counts** for each filter value |
| query | `products.search` (keyword, category, filters, sort) | public | Keyword search (English and Chinese) with the same filters and facets |
| query | `products.bySlug` | public | Product detail (localised, market price) |
| query + mutation | `me.get`, `me.update` | customer | Profile (incl. preferred market/locale) |
| query | `cart.preview` | public | Current names, prices, availability and subtotal for the cart in the browser. Saves nothing (D23, [cart design](Notes/cart-design.md)) |
| mutation | `quotes.create` | public or customer | Send a request: `type: "quote"` (items, quantities, custom needs) or `type: "customDesign"` (description, material, stones, size, quantity, budget, deadline, optional base product, attachment keys), plus contact. **Guests may send `quote` only** (email required, no attachments); `customDesign` needs sign-in (Business Plan Q2). Rejected if that type is off for the market. Rate-limited |
| mutation | `quotes.createUploadUrl` | customer | Presigned S3 upload for a reference image (JPEG/PNG/WebP/HEIC, max 10 MB, max 5 per request), rate-limited |
| query | `quotes.listMine` | customer | The customer's own quote requests and their status |
| mutation | `admin.markets.*` | admin | Manage markets |
| mutation | `admin.categories.*` | admin | Manage categories & attributes |
| mutation | `admin.products.*` | admin | Manage products, variants, prices, translations, minimum order, lead time |
| mutation | `admin.suppliers.*` | admin | Manage suppliers (factories). Never exposed by public procedures |
| query + mutation | `admin.quotes.*` | admin | Request inbox (quotes and custom designs, filter by type); view attachments via short-lived signed URLs; set status (new, replied, closed, spam) |
| query + mutation | `admin.stores.*` | admin | Store settings, including buying options and business details |
| mutation | `admin.products.create`, `update`, `createVariant`, `updateVariant` | admin | Built. Each returns the whole product. An update sends the `updatedAt` it started from, and is refused (`CONFLICT`) if someone else has saved since |
| query | `admin.categories.list` | admin | Built. Categories with all their attributes, for the product forms |
| mutation | `admin.products.createMediaUpload` | admin | Get presigned S3 upload URL |

### 3.3 Database (DynamoDB, single table)

One table with `PK`/`SK` and two GSIs, on-demand billing, point-in-time recovery on in prod.

| Entity | PK | SK | GSI1 (PK / SK) | GSI2 (PK / SK) |
| --- | --- | --- | --- | --- |
| Market | `MARKET#<marketId>` | `META` | | |
| Store | `STORE#<storeId>` | `META` | | |
| Category | `STORE#<storeId>` | `CAT#<categoryId>` | | |
| Product | `PRODUCT#<productId>` | `META` | `STORE#<storeId>#CAT#<categoryId>` / `<status>#<createdAt>` | `STORE#<storeId>#SLUG` / `<slug>` |
| Variant | `PRODUCT#<productId>` | `VAR#<variantId>` | `STORE#<storeId>#VARIANT` / `<sku>` | |
| Customer profile | `USER#<cognitoSub>` | `PROFILE` | | |
| Supplier | `STORE#<storeId>` | `SUPPLIER#<supplierId>` | | |
| Quote request | `QUOTE#<quoteId>` | `META` | `STORE#<storeId>#QUOTE` / `<status>#<createdAt>` | `USER#<cognitoSub>#QUOTE` / `<createdAt>` (signed-in only) |

**Translations and prices live on the item** (simple, one read per product):

```jsonc
// Product (META) — abbreviated
{
  "name":        { "en": "Classic Solitaire Ring", "zh-CN": "经典单钻戒指" },
  "description": { "en": "...", "zh-CN": "..." },
  "slug": "classic-solitaire-ring",
  "markets": ["AU", "CN"],                // where it is sold (add "US" when that market is switched on)
  "attributes": { "metal": "18k-white-gold", "gemstone": "diamond" },
  "trade": {                              // wholesale info, shown publicly
    "minOrderQty": 30, "leadTimeDays": 25,   // lead time applies to made-to-order variants
    "customOptions": ["logo", "packaging", "metalColour"]
  },
  "supplierId": "01J..."                  // admin-only: stripped from every public response
}
// Variant — abbreviated
{
  "sku": "RING-CS-18WG-6",
  "options": { "ringSize": "6" },
  "basePrice": { "amount": 129900, "currency": "AUD" },   // used by markets in "converted" mode
  "prices": {                              // optional manual prices per market; always win over converted (Q11)
    "CN": { "amount": 599900, "currency": "CNY" }
  },
  "fulfilment": "stock",                   // "stock" (ready stock, quantity tracked) | "madeToOrder" (no limit; product's leadTimeDays shown)
  "stock": 3                               // used only when fulfilment = "stock"
}
```

Main access patterns:

- Market config: `PK=MARKET#id` (all markets are cached; there are only a few)
- Category tree for a store: `PK=STORE#id, begins_with(SK, CAT#)`
- Products in a category, newest first: GSI1 query, `begins_with(SK, PUBLISHED#)`, then filter by `markets` contains the current market
- All variants of a store, or one by SKU: GSI1 `STORE#id#VARIANT`. Without it, a product list would need one query per product
- Product by slug: GSI2
- Product + all variants: `PK=PRODUCT#id`
- Admin quote inbox by status, newest first: GSI1 `STORE#id#QUOTE`, `begins_with(SK, NEW#)`
- A customer's own quote requests: GSI2 `USER#sub#QUOTE`

Conventions:

- **Money** is always `{ amount, currency }` in integer minor units. Never floats, never a bare number.
- Language keys use a base language (`en`) with optional regional overrides (`en-US`) only where wording differs. Fallback order: `en-US` → `en` → store default.
- IDs are ULIDs (sortable by time). Slugs are one per product for Stage 1 (English); per-language slugs can be added for the Next.js site later.
- Every item has `createdAt`, `updatedAt` and `entityType`.
- Variants have optional `weightGrams` and dimensions (for Stage 4 shipping).
- **Supplier data is private.** Public product responses are built from an allow-list of fields, so `supplierId` and supplier details can never leak to buyers. A test checks this.
- A variant price may be absent for a market, meaning "price on request" (wholesale).
- **Custom design attachments** go to `users/<sub>/requests/<requestId>/` in the private user media bucket (§3.5). They are never served by the public media CloudFront distribution: admins view them through short-lived signed URLs. Uploads that are never attached to a request are deleted by an S3 lifecycle rule after 1 day.
- **Price resolution** happens on the server only (`products/pricing.ts`): manual market price if set → else the base price as it is, if it is already in the market's currency (AUD in Australia) → else base price × market rate, then rounded → else "on request". The web app never converts. Responses say which was used, and orders (Stage 2) will snapshot the price and rate.
- **Search and filters (Business Plan Q4, Q5, Q6): built in, no search service.** The catalogue is small (about 20 categories, a few hundred products, several variants each), so the `search` module keeps a compact **catalogue snapshot** per store + market + locale in Lambda memory. It is built from one DynamoDB query, cached for 60 seconds, and dropped when a `product.published`/`product.updated` event arrives. From that snapshot:
  - **Keyword search:** normalised text (lower case, accents removed, full-width → half-width) over name, description, category names, attribute and option labels, and SKUs, in the active language plus English. Chinese uses **substring and 2-character n-gram matching**, which works well at this size without a word-splitting engine. Results are ranked by field (name > category/options > description).
  - **Multi-option filters and facets:** filter values come from category attributes and variant options. A product matches when **any of its variants** matches all selected options (e.g. "rose gold" + "size 7" must be the same variant). Facet counts are worked out in the same pass.
  - The search module has one interface, so OpenSearch Serverless or a hosted search service can replace it if the catalogue ever grows a lot (not expected).

- **Metal can sit on the product or on its variants.** If a product comes in one metal, `metal` is in the product's `attributes`. If shoppers can choose, it is in each variant's `options`. Filters look at both.
- **Category attributes are inherited:** the parent "All jewellery" holds metal, gemstone, carats and collection; each category under it adds its own (style, ring size, length).

> The full data model with example items goes in `docs/data-model.md` before coding starts.

### 3.4 Auth (Cognito)

- One User Pool shared by all storefronts and markets. Sign-in with email; self sign-up on; email verification required.
- Groups: `admin`, added by hand in the Cognito console ([userpool-operation.md](Notes/userpool-operation.md)). Customers have no group. Stage 1 admins: every starting team member (Jam, her China partner, Joe; Business Plan Q7).
- **User details live in Cognito, the source of truth** (D20): given and family name (required by our form), phone, gender and address (optional), under Cognito's standard attribute names. Users edit them in "My account". The Zod schema and the conversion to and from Cognito are in `packages/shared/src/schemas/user-profile.ts`. `picture` holds the path of the file in the user media bucket (§3.5), not a link: signed links expire.
- **Everything else points to the user by `sub`**, Cognito's permanent user ID: requests and orders store the `sub`, never the email. When we need the person's details, the API looks them up in Cognito by `sub`. Orders also copy the name, phone and address used, so later profile edits don't change old orders.
- **What guests can submit (Business Plan Q2):** guests can browse, use the cart and **send quote requests** (email required) without an account. Custom design requests (they upload images) and orders (Stage 2) need a signed-in customer. A guest quote is linked to the customer if they later sign up with the same verified email. The web app keeps the cart and any half-filled form in `localStorage` through sign-up, email verification and sign-in, then returns the user to where they were.
- **Later (Q14):** email sign-in first. Phone-number sign-in for China is added later; the user ID stays the same.
- An app client for the web (no secret, SRP auth). Hosted UI is not used; MUI forms call Amplify Auth instead, so all sign-in screens are translated by our own i18n.
- Cognito's own verification/reset emails (**not built yet**, emails are in English for now): Stage 1 uses a **custom message Lambda trigger** to send them in the user's language (`locale` custom attribute, set at sign-up).
- MFA (authenticator app) is **optional for everyone, admins included**. Making it required for admins is left for a much later stage (D19).
- (**Not built yet**, needs the database) A post-confirmation Lambda trigger creates the `USER#sub / PROFILE` item, only for details Cognito can't hold well (e.g. a trade buyer's company), and publishes `customer.registered`.
- Switch Cognito to **SES** for sending email before public launch or in Stage 3.
- **China later (Q14):** phone-number sign-in is possible with Cognito, but SMS to China requires sender registration. WeChat login is not standard OIDC and would need a custom bridge. Both stay out of Stage 1. The profile model uses `cognitoSub` as the user ID, so adding login methods later doesn't change the data.

### 3.5 Media (S3)

Two buckets per environment:

**User media** (`MediaStack`, built): files that belong to a user.

- Folders, always built by the API from the signed-in user's `sub` (`apps/api/src/lib/user-media.ts`):

  ```
  users/<sub>/profile/picture.jpg             public to view; replaced in place
  users/<sub>/requests/<requestId>/<fileId>   private: custom design images (planned)
  ```

- **Uploading** needs a presigned link from the API. It lasts 5 minutes and allows one path in the user's own folder, one file type and one exact size.
- **Profile pictures are public to view:** any page can show one from the bucket address plus the path (`apps/web/src/lib/userPicture.ts`). Nobody can list the bucket.
- **Everything else is private** and will be downloaded with presigned links.
- The browser crops pictures to a 512 px square JPEG first, which also removes hidden photo data such as the location.
- One folder per user makes it easy to delete everything when someone closes their account.

**Product images and videos** (`MediaStack`, built): public content, so it is served and cached by a CDN.

- Private S3 bucket, served only through CloudFront (Origin Access Control), at its default CloudFront address for the MVP and `media.<domain>` later.
- The admin UI asks the API for a **presigned PUT URL** and then uploads straight to S3, so the Lambda never handles file data.
- Key layout: `stores/<storeId>/products/<productId>/<fileId>.<ext>`.
- Products and variants each have an optional `media` list of images and videos (`mediaSchema` in `packages/shared/src/schemas/product.ts`), in display order. Product media is shared by all variants; variant media is only what is specific to that variant. Records store the path, not the full address.
- A removed or replaced file leaves the product but stays in the bucket. Files uploaded but never saved stay too. Cleaning them up is planned.
- Image resizing: Stage 1 uploads web-ready images (resized client-side to max 2000px, JPEG, up to 5 MB). Videos are MP4 or WebM, up to 100 MB, and uploaded as they are. Later, add on-the-fly resizing without changing stored keys.
- Each item has a `type`, a `path`, `isCover` (exactly one per list) and an optional `description` per language, also used as alt text.

### 3.6 Frontend (React 18 + Vite + MUI)

- **React 18** (decided; the team knows it well).
- MUI v6+ with a theme built from Store config; `@mui/icons-material`.
- React Router (data routers); TanStack Query for server state (query keys include market + locale); React Hook Form + Zod for forms.
- Redux Toolkit (`apps/web/src/state`) for state shared by unrelated parts of the site, first the cart. Not for API data (TanStack Query), filters (page address), forms or one page's own state.
- `react-inner-image-zoom` for zooming into product pictures, used only in `apps/web/src/storefront/components/ZoomableImage.tsx`.
- API calls go through the tRPC client (`apps/web/src/lib/trpc.ts`) with TanStack Query. The client will add the store/market/locale headers automatically. axios (`src/lib/http.ts`) is for REST routes, S3 uploads and other services.
- Admin area under `/admin-portal/*` (`apps/web/src/admin`): a lazy-loaded route bundle, English only. Guarded by the `admin` group, in the page and in the API.

#### Internationalisation (i18n)

- **URL carries market + language:** `/:region-lang/...`, e.g. `/en-au/rings/classic-solitaire-ring`, `/en-us/...`, `/zh-cn/...`.
  - Links can be shared and bookmarked, and the future Next.js site can link to the right market.
  - `/` sends the visitor to the saved preference or a best guess (browser language, CloudFront viewer-country header), and shows a "Switch to your region?" banner. It never silently redirects someone who chose a market.
- **UI text:** `react-i18next` with one JSON file per locale per area (`common.json`, `product.json`, `cart.json`, `account.json`). Translation files are loaded only for the active locale.
  - **No hard-coded text in components.** An ESLint rule flags plain-text strings in JSX.
  - The English files are the source; a CI check fails if a key is missing in another locale.
- **Formatting:** prices with `Intl.NumberFormat(locale, { style: "currency", currency })` (A$1,299.00 / $849.00 / ¥5,999.00), dates with the dayjs helpers in `packages/shared/src/dates.ts`, used by both web and API. Dates are stored and sent as UTC ISO strings. No hand-written currency or date formatting.
- **MUI component text** (date pickers, pagination, etc.) uses MUI's built-in `enUS`/`zhCN` locale packs, picked from the active locale.
- **Fonts:** self-hosted Latin brand font. For Chinese, use the system font stack (`PingFang SC`, `Microsoft YaHei`, `Noto Sans SC`), because Chinese web fonts are very large.
- **Layout:** components must handle text length changes (Chinese is shorter, English longer). Avoid fixed-width buttons and labels.
- `<html lang>` and page titles update with the locale.
- **Cart:** the same for guests and customers, and fully usable without an account (Business Plan Q2). Kept in Redux and `localStorage`, one per account and market, and priced through the public API. A guest's cart moves into the account's at sign-in. Not saved in our database (D23). See the [cart design](Notes/cart-design.md).
- **Country domains later (Business Plan Q15):** `.com.au` and `.com.cn` can both point at the same CloudFront site. A small host → default market map in config decides where `/` sends a first-time visitor. Market and language stay in the URL path, so links are the same on both domains.

#### Working in China

- No Google services in the storefront (Fonts, Analytics, reCAPTCHA, Maps, Firebase). Pick China-friendly options when analytics is added.
- All scripts, fonts and images are served from our own CloudFront domains, with no third-party CDNs (unpkg, jsDelivr, Google CDN).
- AWS global CloudFront has no edge locations in mainland China; Chinese visitors are served from nearby edges (e.g. Hong Kong, Singapore). This is acceptable for Stage 1. If speed in China becomes a problem, options are a China-friendly CDN or hosting in mainland China. The latter needs an ICP licence, a Chinese entity and a separate AWS China account (where Cognito is not available), so it is a major later decision (see Business Plan Q12).

### 3.7 Payments design (Stage 2, planned now)

Nothing is built in Stage 1, but the shape is fixed so the cart and data model fit:

```ts
interface PaymentProvider {
  id: "stripe" | "wechatpay" | "alipay";
  createPayment(order: OrderSnapshot, ctx: MarketContext): Promise<PaymentAction>;
  // PaymentAction: redirect URL | client secret (Stripe Elements) | QR code (WeChat Pay on desktop)
  handleWebhook(rawBody: Buffer, headers: Record<string, string>): Promise<PaymentEvent>;
  refund(paymentId: string, amount: Money): Promise<void>;
}
```

- The market config's `paymentProviders` decides which options the checkout shows.
- One REST webhook endpoint per provider: `/v1/webhooks/:provider` (not tRPC: the provider decides the request format). These verify signatures and publish `payment.succeeded` / `payment.failed` events to EventBridge, and the orders module reacts.
- The order status flow is the same whatever the provider.
- Provider secrets are kept in **AWS Secrets Manager** and never in the repo.
- **Stripe** can also accept WeChat Pay and Alipay for some non-Chinese businesses. If the cross-border model is chosen (Q12), one Stripe integration may cover all three markets at first. To be confirmed at Stage 2 start.

### 3.8 Infrastructure (CDK)

CDK app in `infra/`, split into stacks by concern and lifetime:

| Stack | Resources | Notes |
| --- | --- | --- |
| `DnsStack` | Route 53 hosted zone, ACM certs (us-east-1 for CloudFront) | **Not deployed for the MVP.** Added when a domain is bought; other stacks take an optional domain from config |
| `DataStack` | DynamoDB table (built) | `RemovalPolicy.RETAIN`, deletion protection and backups in prod |
| `MediaStack` | Bucket for users' files; bucket and CloudFront for product media | Built. `RemovalPolicy.RETAIN` in prod |
| `AuthStack` | Cognito user pool, client, admin group, triggers (post-confirmation, custom message) | |
| `ApiStack` | Lambda (Express + tRPC), HTTP API, EventBridge bus | Bundled with `NodejsFunction` (esbuild) |
| `WebStack` | One `StoreSite` construct per storefront: S3 + CloudFront + (optional) DNS record + deploy | `jewellery` now; `pets` later = one more instance |

- **Environments:** `dev` and `prod`, set via CDK context (e.g. `-c env=dev`). Start in **one AWS account** with names prefixed by environment. Move to separate accounts (AWS Organizations) before real customer data or payments arrive.
- Addresses: **MVP (no domain yet):** the CloudFront and API Gateway default addresses, printed as CDK outputs and written into the web app's runtime config. Cognito sends emails with its default sender (low daily limit, fine for a review). **After a domain is bought:** prod `jewellery.<domain>`, `api.<domain>`; dev `jewellery.dev.<domain>`, `api.dev.<domain>`. No code changes, only config.
- CloudFront forwards the `CloudFront-Viewer-Country` header to the API, used only for the "suggested market" banner.
- Tags on all resources: `project`, `env`, `stage`.
- Cost controls: an AWS Budget alarm; on-demand DynamoDB; no NAT gateways or VPC needed.
- Monitoring: CloudWatch alarms on API 5xx and Lambda errors; structured JSON logs (Powertools for AWS Lambda logger).

### 3.9 CI/CD (GitHub Actions)

- **On pull request:** install (pnpm, cached) → lint → typecheck → unit tests → translation key check → `cdk synth`.
- **On push or merge to `dev`:** the same checks, then deploy to `dev` automatically.
- **On push or merge to `main`:** the same checks, then deploy to `prod` automatically.
- Uses GitHub OIDC → an IAM role with only the permissions the deploy needs. No AWS access keys stored as secrets.

### 3.10 Local development

- `pnpm dev` runs the Vite web app and the Express API (via `tsx watch`) together.
- Local API points at the **dev** DynamoDB/Cognito/S3 by default. Optionally DynamoDB Local in Docker for offline work.
- A seed script loads the markets (AU manual pricing; CN converted from AUD with rounding; US off), the `jewellery` store (demo mode on), sample suppliers, and the **AI-generated demo catalogue** (products, translations, prices, trade info and images; Business Plan Q23) from `apps/api/seed` (**built** for markets, stores, categories, 50 products and their variants; no suppliers or images yet): about 20 categories and 100–200 products, each with several variants (Business Plan Q5, Q6). `pnpm seed:dev --reset` deletes and re-adds the demo records only. Removing them for good, so real products can replace them, is not built yet.
- `.env.example` files document all config. No secrets are committed.

---

## 4. Security baseline (Stage 1)

- HTTPS everywhere; HSTS and security headers through a CloudFront response headers policy
- CORS limited to known storefront origins
- All input validated with Zod; least-privilege IAM per Lambda
- Admin routes need the `admin` group; MFA is optional for now (D19)
- S3 buckets private; access only through CloudFront and presigned URLs (short expiry, content-type limited)
- No card or wallet data is ever touched by our systems (Stage 2 uses provider-hosted payment pages/fields)
- Webhook signatures verified for every payment provider (Stage 2)
- API Gateway throttling defaults; consider AWS WAF before public launch

---

## 5. Key decisions (ADR log)

| # | Decision | Why | Alternatives considered |
| --- | --- | --- | --- |
| D1 | Monorepo with pnpm workspaces | Shared types; one PR across layers; room for a Next.js app later | Separate repos |
| D2 | Express on Lambda (one "monolith" function) | Familiar; runs locally; simple to deploy | One Lambda per route; Fastify; NestJS |
| D3 | DynamoDB single-table | Serverless, cheap at low scale, fits known access patterns | Aurora Serverless / RDS Postgres (better ad-hoc querying and search) |
| D4 | Category-defined attributes map | Category-agnostic; supports pets etc. | Fixed jewellery columns |
| D5 | EventBridge bus from day one | Later modules plug in without touching existing code | Direct calls between modules |
| D6 | React 18 SPA (Vite) for the store; Next.js landing site later for SEO | Team experience, fastest to release | Next.js for the whole store now |
| D7 | Single AWS account for Stage 1 | Simpler start | Multi-account from day one |
| D8 | Market + language in the URL path (`/en-au/...`) | Shareable, bookmarkable, SEO-friendly later | Cookie/local setting only; separate domains per country |
| D9 | Prices set per market, not exchange-rate converted | Stable, intentional prices per market | Convert from AUD at runtime |
| D10 | Translations stored as language maps on each item | One read per product; simple admin editing | Separate translation items or tables |
| D11 | `PaymentProvider` interface chosen per market | Stripe for AU (US later), WeChat Pay/Alipay for CN without branching code | Stripe only |
| D12 | Quote and custom design requests share one `Request` entity with a `type` | One inbox, one status flow; both can become orders later | Separate entities and endpoints |
| D13 | Business details stored as store config, not code | Company not registered yet and its country is undecided (Business Plan Q19) | Hard-coded footer/legal text |
| D14 | Search and facets in Lambda memory over a cached catalogue snapshot | A few hundred products (Q5); no extra service or cost; Chinese handled by n-grams | OpenSearch Serverless (costly minimum), Algolia (external service, China access) |
| D15 | Pricing mode per market: manual or converted by admin-set rate, manual overrides | Business Plan Q11; predictable prices; no outside service | Manual only; live exchange-rate feed |
| D16 | Buying options set per store **and** market | All on for the MVP, but any can be turned off for one market if its rules need it (Q12) | Per store only |
| D17 | tRPC for our own API; REST only for webhooks, health checks and outside callers | One Zod schema and automatic types from API to web; TypeScript finds breaking changes; React Query support | REST with hand-written types; REST + OpenAPI code generation; GraphQL |
| D18 | Playwright as the only test tool | One tool for browser, API and unit tests; end-to-end tests use a real browser and API instead of simulated ones | Vitest + Testing Library for unit and component tests, Playwright for end-to-end only |
| D19 | One user pool for customers and admins; MFA optional for everyone at this stage | Very few admins; one account per person; simple sign-in while there is no real data | Separate admin pool with MFA required by Cognito; one pool with the API requiring MFA for admins (possible later) |
| D20 | Cognito is the source of truth for user details; our data stores only the `sub` | One place to edit, nothing to keep in sync. Limits: Cognito returns 60 users per call, unsorted, and its search covers only a few fields. The admin user list loads everyone and sorts and searches in the browser, which suits up to a few thousand users. After that, copy users to DynamoDB for searching only | User details in DynamoDB, kept in sync with Cognito |
| D21 | One bucket for users' files: profile pictures are public to view, everything else is private, and uploads use presigned links. Cognito `picture` holds the path | Pictures show anywhere without an API call; design ideas stay private; files never pass through the Lambda; the path still works if the bucket or domain changes | Presigned download links for pictures too (an API call per picture, no caching); a fully public bucket |
| D22 | "Last active" saved on the user (`custom:last_active`) by a Cognito pre-token-generation trigger | Runs at sign-in and on each hourly token renewal, so it shows activity, not only logins; no database or paid plan | Post-authentication trigger (sign-ins only, and people stay signed in for 30 days); Cognito Plus plan sign-in history |
| D23 | The cart stays in the browser (Redux + `localStorage`), for guests and customers alike | One per account and market. Simple, and no database reads or writes for carts that are never bought. The order is the record that matters. Limits: no cart across devices, no forgotten-cart emails | Cart items in DynamoDB for customers, merged with the guest cart at sign-in (possible later) |

---

## 6. Open technical questions

| # | Question | Proposed |
| --- | --- | --- |
| T1 | Should the admin area be a separate app/subdomain (`admin.<domain>`)? | No for Stage 1: an `/admin-portal` route in the web app. Split later if needed. |
| T2 | Local API against dev AWS or fully offline? | Dev AWS by default |
| T3 | Translation workflow: edit JSON in the repo, or a translation tool (e.g. Crowdin, Lokalise) later? | JSON in the repo for Stage 1 |
| T4 | Per-language product slugs (e.g. Chinese URLs)? | Not in Stage 1; revisit with the Next.js site |
| T5 | How to test the site from China before launch? | A China-based speed/availability testing service, or a tester in China |
| T6 | How to stop spam on the request and upload endpoints without reCAPTCHA (blocked in China)? | Uploads need sign-in with a verified email, so only the guest quote form is open (Q2). For it: API Gateway throttling, per-IP and per-email limits in DynamoDB with TTL, a honeypot field, and a "spam" status in the admin inbox. Consider AWS WAF or a China-friendly CAPTCHA before public launch |

---

## 7. Next planning documents (before coding)

- [ ] `docs/data-model.md`: full entity definitions and example DynamoDB items (markets, translations, prices)
- [ ] `docs/api-spec.md`: Stage 1 procedures and REST routes (request/response shapes live in the Zod schemas)
- [ ] `docs/i18n-guide.md`: locale list, URL rules, translation file layout, fallback rules
- [ ] `docs/wireframes.md`: key screens (home, category, product, cart, quote request, sign-in, market switcher, admin product editor, admin quote inbox)
- [ ] `docs/stage-1-backlog.md`: tasks ordered into milestones

---

## 8. Build log

### Round 1 (2026-12-23): monorepo, CI and web hosting, no business features

**Built**

- pnpm monorepo as in §2: `apps/web`, `packages/shared` (locale list and helpers), `packages/config` (tsconfig presets), `infra`. `apps/api` and `docs/` come later.
- **Web shell** (`apps/web`): React 18 + Vite + MUI, URL language prefix (`/en-au`, `/zh-cn`; `/` picks the saved or browser language), react-i18next with typed keys, MUI component locale packs, light/dark toggle (follows the device until clicked, then remembered), demo notice, placeholder home page. Brand name and demo mode in `src/config/brand.ts`. System fonts only (no Google Fonts).
- **CDK** (`infra`): `HomieStore-<env>-Web` stack with a reusable `StoreSite` construct: private S3 bucket (encrypted, SSL only, public access blocked), CloudFront with Origin Access Control on the free `*.cloudfront.net` address, HTTPS redirect, HTTP/2 and 3, all edge locations (Australia is not in the cheaper price classes), SPA fallback (403/404 → `/index.html`), security headers (HSTS, nosniff, frame deny, referrer policy). Hashed `assets/*` are cached for a year; `index.html` is `no-cache` and the CDN cache is cleared on each deploy. Dev buckets are deleted with the stack; prod buckets are kept.
- `HomieStore-GithubOidc` stack (deployed): GitHub OIDC provider and a deploy role that can only assume the CDK bootstrap roles, limited to the `dev` and `prod` GitHub Environments.
- **CI** (`.github/workflows/ci.yml`): on pull requests and pushes to `dev` and `main`: format check, lint, typecheck, tests, translation key check, web build, `cdk synth`. After the checks pass, a push or merge to `dev` deploys `dev`, and one to `main` deploys `prod`, once the `AWS_DEPLOY_ROLE_ARN` repository variable is set.
- Tests: locale helpers, routing and language switching (jsdom), and CDK assertions (private bucket, OAC, SPA fallback, retention).

**Deployed:** `dev` → https://d368pbbt06kv8d.cloudfront.net, `prod` → https://dpbx60880bms7.cloudfront.net

**Decisions and deviations**

- Source maps are off in production builds for now (they would be publicly downloadable). Revisit with error monitoring.
- No Content-Security-Policy header yet: add it once the API and Cognito addresses are known.
- The ESLint rule that flags plain text in JSX (§3.6) is not added yet; the translation key check is.

**To turn on CI deploys** (once): deploy `pnpm --filter @homie/infra deploy:github-oidc` (done), create GitHub Environments `dev` and `prod` (allow only the `dev` branch to deploy to `dev`, and only `main` to `prod`), and save the `DeployRoleArn` output as the repository variable `AWS_DEPLOY_ROLE_ARN`.

### Database round (2026-12-28): table, first queries and demo catalogue

**Built**

- `HomieStore-<env>-Data` stack: one table, `homie-store-<env>`, with GSI1 and GSI2 (§3.3). Deployed to `dev`.
- Public queries: `stores.get`, `markets.list`, `categories.tree` and `products.list` (filters, facet counts, price range, sorting, paging). `products.search` is next.
- `admin.products.list` (not in the §3.2 draft) feeds the new **Products** page in the admin portal, where each product expands to its variants.
- Seed: 2 markets, 2 stores (`pets` is planned only and not served), 5 categories, 50 products and 266 variants.

**Decisions**

- Record shapes are in `apps/api/src/db/entities.ts`, and all keys are built in `apps/api/src/db/items.ts`.
- The API may only read the table until it has something to save.
- The storefront sends `X-Market`, which follows from the locale in the URL (`packages/shared/src/locales.ts`). The web app does not send `X-Store-Id` yet, so the API uses the `jewellery` store.
