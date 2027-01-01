# Database design: master notes

What is built today, as of 2027-01-01. The code is the source of truth, so if source code updates, confirm with developer joe to update the note to match

| What                         | Where                                                          |
| ---------------------------- | -------------------------------------------------------------- |
| Entities and their fields    | [entities.ts](../../apps/api/src/db/entities.ts)               |
| Keys                         | [items.ts](../../apps/api/src/db/items.ts)                     |
| Reading and writing          | [table.ts](../../apps/api/src/db/table.ts)                     |
| The table itself (AWS CDK)   | [data-stack.ts](../../infra/lib/data-stack.ts)                 |
| Reasons and the full plan    | [Tech-Stack.md §3.3](../Tech-Stack.md)                         |

## 1. Overview

- **One DynamoDB table holds everything:** `homie-store-dev` and `homie-store-prod`.
- **Nine entities:** Market, Store, Category, Product, Variant, ProductContentDraft, PublishedProductContent, PolicyDraft and PolicyVersion.
- **Two extra indexes,** GSI1 and GSI2, for lookups the main keys can't answer.
- **Prod is protected:** point-in-time recovery and deletion protection are on, and the table is kept if its stack is deleted. Dev has none of these.

Not everything is in the table:

| Data                  | Stored in | How it is linked                                          |
| --------------------- | --------- | --------------------------------------------------------- |
| Users and profiles    | Cognito   | User ID (`sub`). Admins are in the `admin` group          |
| Pictures and videos   | S3        | Products, variants, product contents and policies store the file's path, not its URL |

## 2. How the entities relate

```mermaid
erDiagram
  STORE }o--|{ MARKET : "sells in"
  STORE ||--o{ CATEGORY : has
  CATEGORY |o--o{ CATEGORY : "parent of"
  CATEGORY ||--o{ PRODUCT : contains
  PRODUCT }o--|{ MARKET : "sold in"
  PRODUCT ||--|{ VARIANT : "comes in"
  PRODUCT ||--o{ PRODUCT_CONTENT_DRAFT : edits
  PRODUCT ||--o{ PUBLISHED_PRODUCT_CONTENT : shows
  STORE ||--o{ POLICY_DRAFT : edits
  STORE ||--o{ POLICY_VERSION : publishes
```

DynamoDB does not enforce these links. The API checks them when an admin saves.

## 3. Keys

| Entity   | PK                    | SK                 | GSI1PK                             | GSI1SK                 | GSI2PK                 | GSI2SK   |
| -------- | --------------------- | ------------------ | ---------------------------------- | ---------------------- | ---------------------- | -------- |
| Market   | `MARKET#<marketId>`   | `META`             |                                    |                        |                        |          |
| Store    | `STORE#<storeId>`     | `META`             |                                    |                        |                        |          |
| Category | `STORE#<storeId>`     | `CAT#<categoryId>` |                                    |                        |                        |          |
| Product  | `PRODUCT#<productId>` | `META`             | `STORE#<storeId>#CAT#<categoryId>` | `<STATUS>#<createdAt>` | `STORE#<storeId>#SLUG` | `<slug>` |
| Variant  | `PRODUCT#<productId>` | `VAR#<variantId>`  | `STORE#<storeId>#VARIANT`          | `<sku>`                |                        |          |
| ProductContentDraft | `PRODUCT#<productId>#CONTENT-DRAFT` | `<language>` | | | | |
| PublishedProductContent | `PRODUCT#<productId>#CONTENT` | `<language>` | | | | |
| PolicyDraft | `STORE#<storeId>` | `POLICY#<type>#<locale>#DRAFT` | | | | |
| PolicyVersion | `STORE#<storeId>` | `POLICY#<type>#<locale>#VERSION#<publishedAt>` | | | | |

A product and its variants share a PK, so one query reads them all. Its contents have their own PK, so that query stays small. A store, its categories and its policies share one too.

Changing the table's name or its PK/SK makes AWS **replace the table and lose its data**.

## 4. Entities

Every record also has `entityType`, `createdAt`, `updatedAt` and an optional `demo` (written by the seed script). Fields marked `?` are optional.

### Market

Where we sell, in which currency, and how prices are worked out.

| Field                      | Notes                                                                     |
| -------------------------- | ------------------------------------------------------------------------- |
| `marketId`                 | `AU` or `CN`                                                              |
| `name`                     | Translated text                                                           |
| `enabled`                  | Off hides the market                                                      |
| `currency`                 | `AUD` or `CNY`                                                            |
| `locales`, `defaultLocale` | `en-AU`, `zh-CN`, `en-US`                                                 |
| `taxDisplay`               | `inclusive` or `exclusive`                                                |
| `paymentProviders`         | `stripe`, `wechatpay`, `alipay`                                           |
| `pricing`                  | `manual`, or `converted` with `baseCurrency`, `rate`, `rounding` and `rateUpdatedAt` |

### Store

One shop, such as jewellery.

| Field                      | Notes                                                                  |
| -------------------------- | ---------------------------------------------------------------------- |
| `storeId`                  | Readable, such as `jewellery`                                          |
| `status`                   | `active` or `planned`. The API does not serve planned stores           |
| `name`                     | Translated text                                                        |
| `subdomain`                |                                                                        |
| `branding`                 | `wordmark`                                                             |
| `markets`, `defaultMarket` | Market IDs                                                             |
| `buyingOptions`            | Per market: `cart`, `quote` and `customDesign`, each on or off         |
| `business`                 | Trading name, plus legal details that are null until we are registered |
| `demoMode`                 |                                                                        |

### Category

A tree. It decides which attributes its products can have.

| Field        | Notes                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------ |
| `categoryId` | ULID                                                                                       |
| `storeId`    |                                                                                            |
| `parentId`   | Null at the top                                                                            |
| `slug`       | For web addresses                                                                          |
| `name`       | Translated text                                                                            |
| `sortOrder`  |                                                                                            |
| `attributes` | Each is an `option` (fixed choices) or a `number`. Subcategories inherit and add their own |

For example, "All jewellery" holds metal, gemstone, total carats and collection. "Rings" inherits those and adds style and ring size.

### Product

What a shopper sees as one item in the listing. It has no price of its own.

| Field         | Notes                                                                          |
| ------------- | ------------------------------------------------------------------------------ |
| `productId`   | ULID                                                                           |
| `storeId`     |                                                                                |
| `categoryId`  |                                                                                |
| `slug`        | Unique in the store                                                            |
| `status`      | `draft`, `published` or `archived`. Shoppers see only `published`              |
| `name`        | Translated text                                                                |
| `description` | Translated text. The short introduction. The long one is the product content     |
| `markets`     | Where it is sold                                                               |
| `attributes`  | Values shared by every variant, such as `{ "gemstone": "natural-diamond" }`    |
| `trade`       | `minOrderQty`, `leadTimeDays` and `customOptions`                              |
| `media?`      | Pictures and videos shared by all variants, in display order. One is the cover |
| `tags?`       | `A`, `B` or `C`. For admins only                                               |
| `supplierId?` | **Private: never send to shoppers.** Nothing sets it yet                       |

### Variant

One version that can be bought, such as "platinum, size 6". Not one physical piece.

| Field          | Notes                                                                     |
| -------------- | ------------------------------------------------------------------------- |
| `variantId`    | ULID                                                                      |
| `productId`, `storeId` |                                                                   |
| `sku`          | Unique in the store                                                       |
| `options`      | What makes it different, such as `{ "ringSize": "6" }`                    |
| `basePrice?`   | Usually in AUD                                                            |
| `prices?`      | Prices set by hand, per market                                            |
| `fulfilment`   | `stock` or `madeToOrder`                                                  |
| `stock?`       | Pieces on the shelf. Required for `stock`, not allowed for `madeToOrder`  |
| `weightGrams?` |                                                                           |
| `media?`       | Only what is specific to this variant                                     |

### ProductContentDraft and PublishedProductContent

The long, formatted introduction of a product. Each language has its own draft, which admins edit, and its own published text, which shoppers see. Each record is added the first time it is needed. It is not a field of the product, because every list loads all products and this text can be large.

| Field                  | Notes                                                                       |
| ---------------------- | --------------------------------------------------------------------------- |
| `productId`, `storeId` |                                                                             |
| `language`             | `en` or `zh-CN`                                                             |
| `content`              | The same format and limit as a policy's `content` below. Images are in the product's own folder, `stores/<storeId>/products/<productId>/` |

The draft also has `publishedAt`: when that language was last published, or null. If it equals `updatedAt`, shoppers see the latest text. Unlike policies, publishing replaces the old text and keeps no versions. Shoppers can't see any of it yet, because there is no product page.

### PolicyDraft and PolicyVersion

A legal text, such as the privacy policy. Each language has its own text, because each belongs to a market with its own laws. There is one draft per policy and language, and one version for each time it was published.

| Field         | Notes                                                                                |
| ------------- | ------------------------------------------------------------------------------------ |
| `storeId`     |                                                                                      |
| `type`        | `privacy` or `terms`                                                                 |
| `locale`      | `en-AU` or `zh-CN`                                                                   |
| `title`       | In the policy's own language                                                         |
| `content`     | The editor's JSON, saved as text ([rich-text.ts](../../packages/shared/src/schemas/rich-text.ts)). Images are paths in the product media bucket, under `stores/<storeId>/policies/` |
| `publishedAt` | Draft: when the latest version was published, or null. Version: when it was published |

`content` is text rather than a map because DynamoDB allows only 32 levels of nesting. It is limited to 130,000 characters, which always fits in a 400 KB item.

## 5. Rules

- **Money** is `{ amount, currency }` in cents or fen: `{ "amount": 129900, "currency": "AUD" }` is A$1,299.
- **Translated text** is `{ "en": "...", "zh-CN": "..." }`. `en` is required and is the fallback.
- **Attribute or option?** The same for every variant: the product's `attributes`. Different between variants: each variant's `options`. Never both. Metal can be either, so filters look at both.
- **Variants of one product** all use the same option IDs, and no two have the same values.
- **Prices are worked out on the server only** ([pricing.ts](../../apps/api/src/modules/products/pricing.ts)), using the first that applies:
  1. The variant's own price for the market.
  2. The base price, if it is already in the market's currency.
  3. The base price converted at the market's rate, then rounded. A$7,150 × 4.62 = ¥33,033, which becomes ¥33,039.
  4. Otherwise, "price on request".
- **Two admins can't overwrite each other.** A save is refused if the record's `updatedAt` has changed since the form was opened.
- **Shoppers only see published policies.** Publishing saves the draft and adds a version in one step. Versions are never changed or deleted, so we can show what applied on any date.
- **A product and its contents are saved together,** or not at all. Only languages that changed are written. Clearing a text saves an empty one, because the API never deletes records.
- **A new product is saved together with its first variant,** or not at all.

## 6. Queries in use

| To get                         | Query                                                              |
| ------------------------------ | ------------------------------------------------------------------ |
| A market or a store            | Get by PK and SK                                                   |
| A store's categories           | `PK = STORE#<storeId>`, SK starts with `CAT#`                      |
| A policy's draft               | Get by PK and SK                                                   |
| A policy's latest version      | `PK = STORE#<storeId>`, SK starts with `POLICY#<type>#<locale>#VERSION#`, newest first, limit 1 |
| A product and its variants     | `PK = PRODUCT#<productId>`                                         |
| A product's content drafts     | `PK = PRODUCT#<productId>#CONTENT-DRAFT`                           |
| Products in a category         | GSI1, `STORE#<storeId>#CAT#<categoryId>`                           |
| All variants of a store        | GSI1, `STORE#<storeId>#VARIANT`                                    |
| Whether a SKU is taken         | The same, with the SKU as GSI1SK                                   |
| Whether a slug is taken        | GSI2, `STORE#<storeId>#SLUG`, with the slug as GSI2SK              |

The storefront loads the whole catalogue with these, then filters, sorts and counts in memory. This suits a few hundred products. The result is cached for 60 seconds, so shoppers can see an admin's change up to a minute late.

## 7. Demo data

The seed script defines 333 records: 2 markets, 2 stores (`pets` is only planned), 5 categories, 50 products, 266 variants, 4 policy drafts and 4 policy versions. The policies are sample texts, not legal advice.

- `pnpm seed:dev` adds what is missing. Existing records keep their edits.
- `pnpm seed:dev --reset` deletes every record marked `demo`, including any edits made to them, then adds them again. Policy versions published by an admin are not marked `demo`, so they stay, and shoppers keep seeing the newest one. Product contents are not marked either, so they stay with their product.

## 8. Not built yet

Planned in [Tech-Stack.md §3.3](../Tech-Stack.md). None of these exist in the code:

| Entity           | PK                  | SK                                       |
| ---------------- | ------------------- | ---------------------------------------- |
| Customer profile | `USER#<cognitoSub>` | `PROFILE` (profiles are in Cognito today) |
| Supplier         | `STORE#<storeId>`   | `SUPPLIER#<supplierId>`                  |
| Quote request    | `QUOTE#<quoteId>`   | `META`                                   |

The cart is not planned for the database: it stays in the browser ([cart design](../Notes/cart-design.md)).

Orders, payments, refunds and stock history are designed in the [payment plan](../third-party-integrations/payment.md), and shipments in the [shipping plan](../third-party-integrations/shipping.md).

## 9. Known gaps

- **Unique SKUs and slugs are not fully guaranteed.** The API checks first and saves after, so two admins saving the same one at the same moment could both succeed. Unlikely with few admins. The usual fix is a small extra record per SKU and slug, saved in the same transaction.
- **Stock is only a number an admin types.** Before checkout, it needs to go down safely when several people buy at once.
