# Tech Stack & Architecture — Stage 1

> Status: **DRAFT — Stage 0 (planning)**. Goes with [Business-Plan.md](../Business/Business-Plan.md).
> Last updated: 2026-12-22

---

## 1. Summary

| Layer | Choice | Notes |
| --- | --- | --- |
| Language | **TypeScript** everywhere | One language across web, API, infra and shared types |
| Package manager | **pnpm** (workspaces) | One monorepo |
| Frontend | **React 18 + Vite + MUI** | SPA; React Router, TanStack Query |
| Internationalisation | **react-i18next** + built-in `Intl` APIs + MUI locale packs | en-AU, en-US, zh-CN |
| Auth | **AWS Cognito** | User pool, `admin` group; Amplify Auth (v6, modular) on the client |
| API | **Node.js + Express** on **AWS Lambda** | Behind API Gateway (HTTP API) with a Cognito JWT authorizer |
| Database | **DynamoDB** | Single-table design, on-demand billing |
| Media | **S3 + CloudFront** | Presigned uploads from the admin UI |
| Web hosting | **S3 + CloudFront** | One distribution per storefront subdomain |
| DNS / TLS | **Route 53 + ACM** | `homie-store.com.au` hosted zone (domain TBD) |
| Infrastructure as code | **AWS CDK v2** (TypeScript) | All resources in this repo |
| Events (for later stages) | **EventBridge** custom bus | Lets payments/comms/delivery plug in later |
| Payments (Stage 2, designed now) | **Stripe** (AU/US), **WeChat Pay + Alipay** (CN) | Behind one `PaymentProvider` interface |
| CI/CD | **GitHub Actions** + AWS OIDC | No long-lived AWS keys in GitHub |
| Validation | **Zod** | Schemas shared between web and API |
| Testing | **Vitest**; Supertest for the API; Playwright (later) | |
| Lint/format | ESLint + Prettier | |
| Runtime | **Node.js 22.x** (Lambda `nodejs22.x`) | Move to the next LTS when Lambda supports it |
| Region | **ap-southeast-2** (Sydney) | ACM certs for CloudFront in `us-east-1` |

---

## 2. Repository layout (pnpm monorepo)

```
homie-store/
├── apps/
│   ├── web/                 # React 18 + Vite + MUI (storefront + /admin)
│   │   └── src/locales/     # en-AU/, en-US/, zh-CN/ translation JSON files
│   ├── api/                 # Express app (runs locally AND on Lambda)
│   └── landing/             # (Stage 5) Next.js marketing site, uses the same API
├── packages/
│   ├── shared/              # Zod schemas, TS types, market & locale constants
│   └── config/              # Shared tsconfig / eslint / prettier presets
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
       jewellery.homie-store.com.au        api.homie-store.com.au       media.homie-store.com.au
                     │                              │                          │
              CloudFront (web)              API Gateway (HTTP API)      CloudFront (media)
                     │                     + Cognito JWT authorizer            │
               S3 (web build)                        │                    S3 (media)
                                              Lambda: Express app  ──presigned PUT──┘
                                                │            │
                                           DynamoDB     EventBridge bus ──► (Stage 2+: payments,
                                          (one table)                          emails, delivery)
                     Cognito User Pool ◄── web sign-in (Amplify Auth)

   Stage 2: Stripe / WeChat Pay / Alipay ──webhooks──► api.homie-store.com.au/v1/webhooks/:provider
```

### 3.1 Storefronts and markets: the two "context" dimensions

Every request is handled in the context of a **store** (what is sold) and a **market** (where, in what currency/language):

| Dimension | Examples | Comes from | Controls |
| --- | --- | --- | --- |
| **Store** | `jewellery`, later `pets` | Subdomain (`jewellery.homie-store.com.au`) | Categories, products, branding/theme |
| **Market** | `AU`, `US`, `CN` | URL path prefix (`/en-au/...`, see §3.6) | Currency, prices, availability, tax display, payment providers |
| **Locale** | `en-AU`, `en-US`, `zh-CN` | URL path prefix | UI text, product translations, number/date formats |

The web app sends these on each API call as headers: `X-Store-Id`, `X-Market`, `Accept-Language`. The API checks them against store/market config and returns localised, market-priced data.

#### Category-agnostic design

- A **Store** record holds the storefront's name, subdomain, theme/branding config and enabled markets.
- **Category attributes:** each category lists the attributes its products use (e.g. Rings: `metal`, `gemstone`, `ringSize`; later pets Food: `species`, `weightKg`). Products store values in a flexible `attributes` map that the API validates against the category. Attribute labels and option values are translatable.
- **One API and one table for all stores.** A new storefront needs data plus one CDK `StoreSite` construct instance.

**Market config** (stored as data, cached in the API, mirrored as types in `packages/shared`):

```ts
// example shape
{
  marketId: "CN",
  enabled: false,
  currency: "CNY",
  locales: ["zh-CN"], defaultLocale: "zh-CN",
  taxDisplay: "inclusive",          // AU: inclusive (GST), US: exclusive
  paymentProviders: ["wechatpay", "alipay"],   // AU/US: ["stripe"]
  // later: shippingZones, legal page links, analytics provider
}
```

### 3.2 API (Express on Lambda)

- Uses `@codegenie/serverless-express` (the maintained successor of `@vendia/serverless-express`) to wrap the Express app. The **same app** runs locally with `pnpm dev` (plain Node) and on Lambda.
- **Organised by module:** each business area is a self-contained Express router with its own routes, service and repository:
  ```
  apps/api/src/modules/
    stores/  markets/  categories/  products/  media/  cart/  customers/
    # later: orders/  payments/  notifications/  shipping/  tax/
  ```
- **Layers inside each module:** `routes` (HTTP + Zod validation) → `service` (business rules) → `repository` (DynamoDB). Only repositories touch DynamoDB.
- **Request context middleware** resolves `store`, `market` and `locale` once per request and puts them on `req.ctx`. Services use them and never read headers directly.
- **Localised responses:** public catalogue endpoints return product text in the requested locale (falling back to the store's default language) and the price for the requested market only. Admin endpoints return all translations and all market prices.
- **Domain events:** services publish events to EventBridge (`customer.registered`, `product.published`, `cart.updated`). Nothing subscribes in Stage 1.
- **Auth:** API Gateway checks the Cognito JWT on protected routes. Express middleware reads the claims (`sub`, `cognito:groups`) and enforces `admin`-only routes.
- **Errors:** a consistent JSON error shape `{ error: { code, message, details? } }`, where `code` is stable so the web app can show a translated message.
- **Versioning:** `/v1/...` prefix.

#### Stage 1 endpoints (draft)

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/v1/stores/:storeId` | public | Store config (branding, enabled markets) |
| GET | `/v1/markets` | public | Enabled markets with currency and locales |
| GET | `/v1/categories` | public | Category tree (localised) |
| GET | `/v1/products?category=&sort=&cursor=` | public | Product listing for the market (paginated, localised) |
| GET | `/v1/products/:slug` | public | Product detail (localised, market price) |
| GET | `/v1/me` / PUT `/v1/me` | customer | Profile (incl. preferred market/locale) |
| GET | `/v1/cart` | customer | Get saved cart for the current store + market |
| PUT | `/v1/cart/items/:variantId` | customer | Add / set quantity |
| DELETE | `/v1/cart/items/:variantId` | customer | Remove item |
| POST | `/v1/cart/merge` | customer | Merge guest (browser) cart on sign-in |
| POST/PUT/DELETE | `/v1/admin/markets[...]` | admin | Manage markets |
| POST/PUT/DELETE | `/v1/admin/categories[...]` | admin | Manage categories & attributes |
| POST/PUT/DELETE | `/v1/admin/products[...]` | admin | Manage products, variants, prices, translations |
| POST | `/v1/admin/media/upload-url` | admin | Get presigned S3 upload URL |

### 3.3 Database (DynamoDB, single table)

One table with `PK`/`SK` and two GSIs, on-demand billing, point-in-time recovery on in prod.

| Entity | PK | SK | GSI1 (PK / SK) | GSI2 (PK / SK) |
| --- | --- | --- | --- | --- |
| Market | `MARKET#<marketId>` | `META` | | |
| Store | `STORE#<storeId>` | `META` | | |
| Category | `STORE#<storeId>` | `CAT#<categoryId>` | | |
| Product | `PRODUCT#<productId>` | `META` | `STORE#<storeId>#CAT#<categoryId>` / `<status>#<createdAt>` | `STORE#<storeId>#SLUG` / `<slug>` |
| Variant | `PRODUCT#<productId>` | `VAR#<variantId>` | | |
| Customer profile | `USER#<cognitoSub>` | `PROFILE` | | |
| Cart item | `USER#<cognitoSub>` | `CART#<storeId>#<marketId>#<variantId>` | | |

**Translations and prices live on the item** (simple, one read per product):

```jsonc
// Product (META) — abbreviated
{
  "name":        { "en": "Classic Solitaire Ring", "zh-CN": "经典单钻戒指" },
  "description": { "en": "...", "zh-CN": "..." },
  "slug": "classic-solitaire-ring",
  "markets": ["AU", "US", "CN"],          // where it is sold
  "attributes": { "metal": "18k-white-gold", "gemstone": "diamond" }
}
// Variant — abbreviated
{
  "sku": "RING-CS-18WG-6",
  "options": { "ringSize": "6" },
  "prices": {                              // integer minor units per market
    "AU": { "amount": 129900, "currency": "AUD" },
    "US": { "amount": 84900,  "currency": "USD" },
    "CN": { "amount": 599900, "currency": "CNY" }
  },
  "stock": 3
}
```

Main access patterns:

- Market config: `PK=MARKET#id` (all markets are cached; there are only a few)
- Category tree for a store: `PK=STORE#id, begins_with(SK, CAT#)`
- Products in a category, newest first: GSI1 query, `begins_with(SK, PUBLISHED#)`, then filter by `markets` contains the current market
- Product by slug: GSI2
- Product + all variants: `PK=PRODUCT#id`
- Customer's cart for a store + market: `PK=USER#sub, begins_with(SK, CART#<storeId>#<marketId>#)`

Conventions:

- **Money** is always `{ amount, currency }` in integer minor units. Never floats, never a bare number.
- Language keys use a base language (`en`) with optional regional overrides (`en-US`) only where wording differs. Fallback order: `en-US` → `en` → store default.
- IDs are ULIDs (sortable by time). Slugs are one per product for Stage 1 (English); per-language slugs can be added for the Next.js site later.
- Every item has `createdAt`, `updatedAt` and `entityType`.
- Variants have optional `weightGrams` and dimensions (for Stage 4 shipping).
- Search/filter is basic in Stage 1. If search becomes important, add OpenSearch Serverless or a hosted search service in a later stage, fed by DynamoDB Streams. Chinese text search needs a search engine that handles Chinese word splitting.

> The full data model with example items goes in `docs/data-model.md` before coding starts.

### 3.4 Auth (Cognito)

- One User Pool shared by all storefronts and markets. Sign-in with email; self sign-up on; email verification required.
- Groups: `admin` (added manually). Customers have no group.
- An app client for the web (no secret, SRP auth). Hosted UI is not used; MUI forms call Amplify Auth instead, so all sign-in screens are translated by our own i18n.
- Cognito's own verification/reset emails: Stage 1 uses a **custom message Lambda trigger** to send them in the user's language (`locale` custom attribute, set at sign-up).
- MFA optional for customers and **required for admins** (proposed).
- A post-confirmation Lambda trigger creates the `USER#sub / PROFILE` item and publishes `customer.registered`.
- Switch Cognito to **SES** for sending email before public launch or in Stage 3.
- **China later (Q14):** phone-number sign-in is possible with Cognito, but SMS to China requires sender registration. WeChat login is not standard OIDC and would need a custom bridge. Both stay out of Stage 1. The profile model uses `cognitoSub` as the user ID, so adding login methods later doesn't change the data.

### 3.5 Media (S3)

- Private S3 bucket, served only through CloudFront (Origin Access Control) at `media.homie-store.com.au`.
- The admin UI asks the API for a **presigned PUT URL** and then uploads straight to S3, so the Lambda never handles file data.
- Key layout: `stores/<storeId>/products/<productId>/<imageId>.<ext>`.
- Image resizing: Stage 1 uploads web-ready images (resized client-side to max 2000px, WebP/JPEG). Later, add on-the-fly resizing without changing stored keys.
- Image alt text is stored per language.

### 3.6 Frontend (React 18 + Vite + MUI)

- **React 18** (decided; the team knows it well).
- MUI v6+ with a theme built from Store config; `@mui/icons-material`.
- React Router (data routers); TanStack Query for server state (query keys include market + locale); React Hook Form + Zod for forms.
- A small typed API client in `apps/web/src/api` that adds the store/market/locale headers automatically.
- Admin area under `/admin/*`: a lazy-loaded route bundle, guarded by the `admin` group.

#### Internationalisation (i18n)

- **URL carries market + language:** `/:region-lang/...`, e.g. `/en-au/rings/classic-solitaire-ring`, `/en-us/...`, `/zh-cn/...`.
  - Links can be shared and bookmarked, and the future Next.js site can link to the right market.
  - `/` sends the visitor to the saved preference or a best guess (browser language, CloudFront viewer-country header), and shows a "Switch to your region?" banner. It never silently redirects someone who chose a market.
- **UI text:** `react-i18next` with one JSON file per locale per area (`common.json`, `product.json`, `cart.json`, `account.json`). Translation files are loaded only for the active locale.
  - **No hard-coded text in components.** An ESLint rule flags plain-text strings in JSX.
  - The English files are the source; a CI check fails if a key is missing in another locale.
- **Formatting:** prices with `Intl.NumberFormat(locale, { style: "currency", currency })` (A$1,299.00 / $849.00 / ¥5,999.00), dates with `Intl.DateTimeFormat`. No hand-written currency formatting.
- **MUI component text** (date pickers, pagination, etc.) uses MUI's built-in `enUS`/`zhCN` locale packs, picked from the active locale.
- **Fonts:** self-hosted Latin brand font. For Chinese, use the system font stack (`PingFang SC`, `Microsoft YaHei`, `Noto Sans SC`), because Chinese web fonts are very large.
- **Layout:** components must handle text length changes (Chinese is shorter, English longer). Avoid fixed-width buttons and labels.
- `<html lang>` and page titles update with the locale.
- **Guest cart:** stored in `localStorage` per store + market and merged via `/v1/cart/merge` after sign-in.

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
- One webhook endpoint per provider: `/v1/webhooks/:provider`. These verify signatures and publish `payment.succeeded` / `payment.failed` events to EventBridge, and the orders module reacts.
- The order status flow is the same whatever the provider.
- Provider secrets are kept in **AWS Secrets Manager** and never in the repo.
- **Stripe** can also accept WeChat Pay and Alipay for some non-Chinese businesses. If the cross-border model is chosen (Q12), one Stripe integration may cover all three markets at first. To be confirmed at Stage 2 start.

### 3.8 Infrastructure (CDK)

CDK app in `infra/`, split into stacks by concern and lifetime:

| Stack | Resources | Notes |
| --- | --- | --- |
| `DnsStack` | Route 53 hosted zone, ACM certs (us-east-1 for CloudFront) | Shared by environments |
| `DataStack` | DynamoDB table, media S3 bucket | `RemovalPolicy.RETAIN` in prod |
| `AuthStack` | Cognito user pool, client, admin group, triggers (post-confirmation, custom message) | |
| `ApiStack` | Lambda (Express), HTTP API, authorizer, EventBridge bus | Bundled with `NodejsFunction` (esbuild) |
| `WebStack` | One `StoreSite` construct per storefront: S3 + CloudFront + DNS record + deploy | `jewellery` now; `pets` later = one more instance |

- **Environments:** `dev` and `prod`, set via CDK context (e.g. `-c env=dev`). Start in **one AWS account** with names prefixed by environment. Move to separate accounts (AWS Organizations) before real customer data or payments arrive.
- Domains: prod `jewellery.homie-store.com.au`, `api.homie-store.com.au`; dev `jewellery.dev.homie-store.com.au`, `api.dev.homie-store.com.au`.
- CloudFront forwards the `CloudFront-Viewer-Country` header to the API, used only for the "suggested market" banner.
- Tags on all resources: `project`, `env`, `stage`.
- Cost controls: an AWS Budget alarm; on-demand DynamoDB; no NAT gateways or VPC needed.
- Monitoring: CloudWatch alarms on API 5xx and Lambda errors; structured JSON logs (Powertools for AWS Lambda logger).

### 3.9 CI/CD (GitHub Actions)

- **On pull request:** install (pnpm, cached) → lint → typecheck → unit tests → translation key check → `cdk synth`.
- **On merge to `main`:** deploy to `dev` automatically.
- **Production:** manual approval (GitHub Environment protection) or a release tag deploys to `prod`.
- Uses GitHub OIDC → an IAM role with only the permissions the deploy needs. No AWS access keys stored as secrets.

### 3.10 Local development

- `pnpm dev` runs the Vite web app and the Express API (via `tsx watch`) together.
- Local API points at the **dev** DynamoDB/Cognito/S3 by default. Optionally DynamoDB Local in Docker for offline work.
- A seed script loads the markets (AU/US/CN), the `jewellery` store and sample products with translations and prices.
- `.env.example` files document all config. No secrets are committed.

---

## 4. Security baseline (Stage 1)

- HTTPS everywhere; HSTS and security headers through a CloudFront response headers policy
- CORS limited to known storefront origins
- All input validated with Zod; least-privilege IAM per Lambda
- Admin routes need the `admin` group; admins use MFA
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
| D11 | `PaymentProvider` interface chosen per market | Stripe for AU/US, WeChat Pay/Alipay for CN without branching code | Stripe only |

---

## 6. Open technical questions

| # | Question | Proposed |
| --- | --- | --- |
| T1 | Should the admin area be a separate app/subdomain (`admin.homie-store.com.au`)? | No for Stage 1: an `/admin` route in the web app. Split later if needed. |
| T2 | Local API against dev AWS or fully offline? | Dev AWS by default |
| T3 | Translation workflow: edit JSON in the repo, or a translation tool (e.g. Crowdin, Lokalise) later? | JSON in the repo for Stage 1 |
| T4 | Per-language product slugs (e.g. Chinese URLs)? | Not in Stage 1; revisit with the Next.js site |
| T5 | How to test the site from China before launch? | A China-based speed/availability testing service, or a tester in China |

---

## 7. Next planning documents (before coding)

- [ ] `docs/data-model.md`: full entity definitions and example DynamoDB items (markets, translations, prices)
- [ ] `docs/api-spec.md`: Stage 1 endpoints with request/response shapes (or an OpenAPI file)
- [ ] `docs/i18n-guide.md`: locale list, URL rules, translation file layout, fallback rules
- [ ] `docs/wireframes.md`: key screens (home, category, product, cart, sign-in, market switcher, admin product editor)
- [ ] `docs/stage-1-backlog.md`: tasks ordered into milestones
