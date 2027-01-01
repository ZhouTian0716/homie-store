# Business Plan — Jewellery Sourcing & Online Store (Working Name: `homie-store`)

> Status: **DRAFT — Stage 0 (planning)**. No code is written until this document and [Tech-Stack.md](../Tech/Tech-Stack.md) are signed off.
> Last updated: 2027-01-01 (the cart is kept in the browser, not across devices). Main revision: 2026-12-22 (after Jam's visit to Panyu and Meilong, and the team's answers to Q2–Q23)
>
> **Team (Q16):** Jam: product owner and content · Jam's China partner *(name TBC)*: China market · Joe: developer and Australia market
> (Ownership and company details are not final; the site reads them from configuration, see Q17.)

---

## 1. Vision

Jam, her China-market partner and Joe plan a **jewellery sourcing and trading company**. They will **not make jewellery themselves**. They work with factories in Guangdong's two main jewellery manufacturing centres, **Panyu and Meilong** (§2.1), and sell those products under their own company to buyers **in China and overseas**.

This project builds the company's own online store and showroom, in the style of a premium brand site (e.g. tiffany.com.au), rather than renting a shop on a marketplace or a hosted platform.

- **First step: an MVP to review.** No business is registered yet. The MVP runs on a **free AWS web address** (e.g. `d1a2b3c4.cloudfront.net`) with **AI-generated demo products and images** (Q23). The team uses it, then decides on the real-world steps: registering the company, buying a domain, trademarks and payments.
- **First vertical:** jewellery. The brand is chosen after the review. Domains planned for later: `.com.au` for Australia and `.com.cn` for China *(Q15)*.
- **Long term:** the same platform can run other storefronts (e.g. pets) without a rewrite. The brand, logo and even the main product category may change, so the platform must not be tied to jewellery.
- **Markets:** **Australia and China** first *(Q20)*, each with its own language, currency and payment methods. More countries (e.g. the United States) are added later as configuration, with no code changes.

### Guiding principles

1. **Category-agnostic core.** Jewellery is *data*, not code. The database, API and admin tools treat "jewellery" as just one storefront with its own categories and product attributes.
2. **Market-agnostic core.** Language, currency, prices, tax display and payment methods come from **market configuration**, never hard-coded. Adding a market means adding config and translations, not code.
3. **Stage by stage.** Ship a small, solid MVP, review it, then add payments, communications and delivery as separate modules.
4. **Built to extend.** Every Stage 1 decision should leave a clear place to plug in later modules, without reworking what is already live.
5. **Premium feel.** Clean, image-led and fast. Visual quality matters as much as features for a jewellery brand.
6. **Suppliers stay private.** Factory names, contacts and costs are visible to admins only. Buyers deal with our company, never directly with a factory.

---

## 2. Business model & roles

**What we know (from Jam, 2026-12-22):**

- The company sits **between the factories and the buyers**. It finds products, agrees prices and orders with factories, and handles the sales, including sales to other countries.
- It sells **in China and overseas**.
- **Nothing is registered yet,** and where to register is on hold (Q19). The team wants to see the MVP first, then decide on next steps. The MVP does not depend on this decision.
- **Confirmed (Q1):** the company is the **only seller** on the site. Factories do not list products and are not shown on the site.

**Decided (Q18): sell to both businesses and individual shoppers.**

| Model | Buyers | How they buy | What the site needs |
| --- | --- | --- | --- |
| **B2B: wholesale / OEM** | Shops, brands and online sellers, overseas and in China | Bulk orders (e.g. 30–300 pieces per style), custom versions (own logo, packaging, metal colour), price agreed per order | Showroom, minimum order and lead time on each product, a **"Request a quote" form**, buyer accounts. Usually paid by bank transfer against an invoice. |
| **B2C: retail** | Individual shoppers | One item at a time, at a fixed price | Showroom, cart, online checkout (Stripe, WeChat Pay, Alipay) |
| **Both** | Both | Both | Both options on the same product page |

The site offers **both** buying options on the same products: a cart for retail and "Request a quote" for wholesale, plus **custom design requests** (§2.2). All three are on in both markets for the MVP. They are set **per market**, so any of them can be turned off for one market without code changes, for example if a market's rules need it:

| Buying option | 🇦🇺 Australia | 🇨🇳 China |
| --- | --- | --- |
| Cart (retail) | On | On |
| Custom design request | On | On |
| Request a quote (wholesale) | On | On (Q12) |

| Role | Who | What they can do |
| --- | --- | --- |
| **Guest** | Anonymous visitor | Browse, search and filter products, switch market/language, and **use the cart fully** (add, change, see totals in their currency) so they get a real feel for prices. **Can send a quote request** with an email address and no account. **Must sign up** to place an order (Stage 2) or send a custom design request (Q2). |
| **Customer / trade buyer** | Signed-up user | Everything a guest can do, plus submitting requests (and orders from Stage 2), their own cart in the browser they use, a profile (with optional company details for trade buyers) and a list of their requests |
| **Admin** | All starting team members: Jam, her China partner, Joe (Q7) | Manage storefronts, markets, categories, products, translations, prices, images, stock, **suppliers (private)**, **quote and custom design requests** and **business details** |

### 2.1 Where the products come from: Panyu and Meilong

From Jam's visit notes. These figures are typical ranges, to be confirmed with each factory.

| | **Panyu** (Guangzhou; e.g. Shawan, Daluotang) | **Meilong** (Haifeng County, Shanwei; known as "China's jewellery capital") |
| --- | --- | --- |
| **Main materials** | Karat gold, platinum, natural coloured gemstones, diamond-set pieces | 925 sterling silver, gold-plated copper/brass, micro-set cubic zirconia |
| **Typical business** | Mid-to-high-end OEM for export, custom work for brands, detailed design and development | High-volume wholesale, affordable "light luxury" best sellers for online cross-border shops |
| **Minimum order** | Custom/OEM: about **30–100 pieces per style** | Ready stock: about **1–30 pieces**. Custom/OEM: about **50–300 pieces per style** |
| **Price** | Complex craftsmanship, high unit price | Mass production, low unit price, strong wholesale value |

Note: Jam's notes put Meilong in "Shantou". Haifeng County is in Shanwei, next to Shantou.

**What this means for us:**

- **Two product tiers:** fine jewellery (mostly Panyu) and fashion/affordable jewellery (mostly Meilong). Their prices differ by 10–100×, so each product must show its material and tier clearly. Both tiers are sold in **one shop** as separate ranges (Q22).
- **Product data the platform needs:** material (including plating, e.g. "18K gold-plated brass"), stones (natural, lab-grown or cubic zirconia), **variant options** (e.g. metal colour, size, stone, chain length; Q6), **minimum order**, **ready stock or made to order**, **lead time**, **what can be customised** (logo, packaging, metal colour), and the **supplier** (admin only).
- **Honest descriptions:** plated copper or brass must be described as such, never as plain "gold". This is a legal requirement in the AU, US and China markets (§11.2).
- **Our value to buyers** (why they don't go straight to the factory): choosing good factories, quality checks, combining orders from several factories into one shipment, communication in English, and shipping/export paperwork.

### 2.2 One shop, many options (Q22)

One shop offers the full range: fine and fashion jewellery, ready-made and custom. A buyer can:

| Option | For | How it works |
| --- | --- | --- |
| **Buy** | Shoppers | Add ready items to the cart (checkout from Stage 2) |
| **Request a quote** | Shops, brands, online sellers | Choose products and quantities (bulk or OEM with own logo/packaging); we reply with a price. Australia and China (Q12). |
| **Custom design** | Both | Describe a new piece, or change an existing design ("Customise this design"): reference images or sketches, material, stones, size, quantity, budget and deadline. We check with the factories, then reply with a quote. |

Custom design fits Panyu best for one-off or small fine-jewellery orders. Meilong custom work usually needs larger quantities (§2.1). The request form says that a request is not an order, and the admin confirms with a factory before quoting.

### 2.3 Stock: flexible (Q21)

Each product (or variant) is set by the admin to one of:

- **Ready stock:** held by us or the factory. Quantity is tracked, and it ships quickly.
- **Made to order:** no stock limit. The lead time is shown, and the factory makes it after the order.

The admin can switch a product between the two at any time. This also answers Q3.

---

## 3. Markets

| Market | Language(s) | Currency | Price display | Payment methods (Stage 2) |
| --- | --- | --- | --- | --- |
| **Australia (AU)** | English (en-AU) | AUD | Includes GST | Stripe (cards, Apple Pay, Google Pay) |
| *United States (US), later* | English (en-US) | USD | Excludes sales tax (added at checkout) | Stripe (cards, Apple Pay, Google Pay) |
| **China (CN)** | Simplified Chinese (zh-CN) | CNY | Final price shown | WeChat Pay, Alipay |

**Decided (Q20): Australia and China first.** The US row shows how another market is added: its configuration exists but stays switched off. Adding a market is configuration and translations only. For **B2B buyers** in any market, the usual payment is a bank transfer against an invoice, often in USD (Stage 2).

What this means for the platform:

- **Language:** all site text (buttons, menus, messages) and product content (names, descriptions) can be translated. Customers can switch language and market at any time.
- **Currency & prices (Q11: allow both):** each market uses one of two pricing modes, and the admin can switch it:
  - **Manual:** the admin sets the price for that market (e.g. A$1,299 / ¥5,999). Prices look intentional and stay stable.
  - **Converted:** the price is worked out from the product's base price using an **exchange rate the admin sets**, then rounded to a tidy number (e.g. ¥5,999). A manual price on a product always wins over the converted one.
  - Exchange rates are typed in by the admin for now, not fetched from an outside service. Prices therefore never change unexpectedly, and the site doesn't depend on another service.
  - For wholesale, the site can show the price as "on request" plus the minimum order.
- **Availability:** a product can be sold in some markets but not others.
- **One cart = one market.** A cart's currency matches its market. Each market has its own cart: switching market shows that market's cart, and switching back shows the first one again.
- **Payments:** Stripe for AU (and the US later), and WeChat Pay/Alipay for China. The platform supports more than one payment provider, chosen per market. This is built in Stage 2 but designed for now.

### China: important considerations

The products are **made in China**. Selling them to buyers **inside China** is therefore a **domestic sale**, not the cross-border import model the earlier draft assumed for China. These must be decided before China goes live (not blocking the MVP):

- **Selling model for China** *(Q12)*: **retail and wholesale both on in the MVP**, because China is a large wholesale market. The MVP is a private demo, so no real sales happen and market rules do not block it. Each buying option can be turned off for China by a setting, if a rule needs it at launch. **How** we legally sell in China still depends on Q19 (on hold):
  - **Domestic selling** normally needs a **mainland Chinese company**, Chinese payment merchant accounts (WeChat Pay, Alipay), official invoices (*fapiao*), and an **ICP filing** if the site is hosted in China. Many Chinese buyers, especially trade buyers, buy through platforms and WeChat (e.g. 1688, Tmall, Douyin, WeChat mini-programs) rather than a standalone website *(verify for our buyers)*.
  - **Overseas-only company:** if the company is registered outside mainland China, selling to Chinese buyers is harder. In that case retail sales in China may need a platform or partner until a Chinese company exists.
- **Site speed and access in China:** some common web services (Google Fonts, Google Analytics, reCAPTCHA, Google Maps) are blocked in China. The site must not depend on them. The free AWS address used for the MVP is served from outside mainland China and may be slow there. This is acceptable for the review.
- **Personal data:** China's privacy law (PIPL) has rules about Chinese customers' data stored overseas. Get advice before the China launch.
- **Sign-in habits:** Chinese customers often expect phone-number or WeChat login. **Email is fine to start (Q14);** phone-number sign-in for China comes later (Stage 5). Text messages to Chinese phone numbers need sender registration.
- **Chinese content:** for the MVP, Chinese text is AI-generated to fit our products and situation. Long term, Jam writes and maintains it (Q13).

---

## 4. Stage roadmap

| Stage | Theme | Main features | Status |
| --- | --- | --- | --- |
| **0** | Planning | Business plan, tech stack, data model, wireframes | 🟡 In progress |
| **1** | **MVP for review:** catalogue + accounts + cart + quote and custom design requests + AU/CN markets, on a free AWS address with AI-generated demo content | See §5 | ⏳ Next |
| **Review** | **Go / no-go decision** | The team uses the MVP, decides where to register (Q16, Q19) and plans the real-world setup: company, domains, trademark, real product photos (§11) | **Target: 2–3 weeks from 2026-12-22, i.e. about 5–12 January 2027 (Q8)** |
| **2** | Checkout & payments | Checkout flow, orders, **Stripe (AU)**, **WeChat Pay / Alipay (CN)**, tax handling per market, order history. **B2B and custom design:** turn a quote into an order, deposits, invoices, bank transfer payments | Later |
| **3** | Communications | Transactional emails (welcome, order confirmation, quote replies, shipping) in the customer's language, newsletter, contact form | Later |
| **4** | Delivery & fulfilment | Shipping rates per market, international shipping, carrier integration, tracking, returns. **B2B:** purchase orders to factories, quality-check status, combined shipments | Later |
| **5** | Growth | **Next.js marketing/landing site** (for SEO), wishlist, reviews, promotions, analytics, wholesale price tiers by quantity, second storefront (e.g. pets), China phone-number login (then WeChat) | Later |

The order of Stages 2–5 can change after the review. Because both retail and B2B are planned, the review also decides which part of Stage 2 comes first: card checkout (retail) or quote-to-order with invoices (B2B and custom design).

**SEO approach (decided):** SEO is not a Stage 1 goal. The store stays a React 18 single-page app (fastest to build with the team's experience). Later, a separate **Next.js landing site** handles search engines and marketing, and sends visitors into the store.

---

## 5. Stage 1 scope (MVP for review)

The MVP is a **working demo for the team**, not a public launch. It needs no registered business, domain or payment account. It runs on the free web addresses AWS gives each service. Moving to the real domain later is a configuration change.

### 5.1 In scope

#### Customer-facing (free AWS address, e.g. `d1a2b3c4.cloudfront.net`)

- Home page with hero banner and featured categories/products (content managed by the admin)
- Category pages with product grid, sorting (newest, price) and **filters on several options at once** (e.g. material + metal colour + stone + price range), using each category's attributes and variant options (Q6)
- Product detail page: image gallery, description, price in the market's currency (or "price on request"), variant picker (e.g. ring size), **ready stock or made to order** (with lead time), **minimum order and what can be customised**, and a **"Customise this design"** button
- **Keyword search** in English and Chinese (Q4) across product names, descriptions, categories, materials, options and SKUs, with the same filters available on the results
- **Market & language switcher** in the header. All site text translatable, with prices and dates formatted per market. For the review, **AU and CN** are switched on. The US configuration exists but is off (Q20).
- Account: sign up with email, email verification, sign in, sign out, forgot/reset password
- Profile: name, phone (optional), preferred market and language, marketing opt-in flag (stored only; not used until Stage 3), **optional company name, country and business type** for trade buyers
- Cart: add, update quantity, remove, see totals; **guests can do all of this** (Q2). The cart is kept in the browser, one per account and market. At sign-in, what a guest added moves into the account's cart. It does not follow the customer to another device
- Cart shows subtotal in the market's currency. For guests, the "Checkout" button asks them to sign up or sign in. For signed-in customers it shows "coming soon" until Stage 2.
- **Request a quote:** from a product page or the cart, a buyer sends the items and quantities, optional target price, custom needs (logo, packaging, metal colour), country and contact details. **Guests can send one** with an email address (Q2); signed-in buyers have their details filled in and see their past requests and their status. Guests can't attach files. Available in AU and CN (Q12).
- **Custom design request:** from a "Custom design" page, or "Customise this design" on a product. The buyer gives a description, up to 5 reference images or sketches, material and stone preferences, size, quantity, budget range, deadline and contact details. **Sign-in required to submit** (a guest is asked to sign up first, and the form keeps what they typed), because it includes image uploads. Buyers see it with their other requests.
- Cart, quote requests and custom design requests are each switched on or off **per market** (§2): all on for both AU and CN in the MVP (Q12, Q18).
- **Demo notice:** every page shows a small "Demo: sample products" notice until the real launch.
- Responsive (mobile first), accessible (WCAG 2.1 AA target)
- Basic legal pages: Privacy Policy, Terms (placeholder content)
- Footer and legal pages show the **business details** (company name, owners, registration number, contact) from configuration, with "to be confirmed" until they are set (Q17, Q19)

#### Admin

- Admin sign-in (same login system, admin role)
- Manage **storefronts** (just "jewellery" for now), including which buying options are on in each market
- Manage **markets**: turn a market on/off, set its currency and languages, choose its **pricing mode** (manual or converted) and set its **exchange rate and rounding** (Q11)
- Manage **categories** (nested, e.g. Rings → Engagement Rings) and the **attributes** each category uses (e.g. material, plating, stone, carat)
- Manage **products**: create, edit, archive; draft/published status; **variants** built from option types (e.g. metal colour × size), each with SKU and stock quantity; **base price** plus **manual price per market** where wanted (or "on request"); **which markets it is sold in**; **name/description per language**; **minimum order, lead time, custom options**; **ready stock or made to order** (switchable at any time; stock is tracked only for ready stock)
- Manage **suppliers** (factory name, location such as Panyu or Meilong, contact, notes) and link each product to a supplier. **Admins only.**
- **Request inbox** for quote and custom design requests: list, filter by type, view details and attached images, set status (new, replied, closed, spam). Replies happen outside the system for now (email or WeChat).
- **Business details:** company name, owners, registration number, tax ID, contact address and email. All optional for the MVP.
- Upload and reorder product images
- Admin area itself in English only (Stage 1)
- Admin accounts for every starting team member: Jam, her China partner and Joe (Q7)

#### Demo content

- An **AI-generated demo catalogue** with images and text in English and Chinese *(Q13, Q23)*, written to fit the real business: fine pieces in the style of Panyu and fashion pieces in the style of Meilong, with realistic materials, prices, minimum orders and lead times. Loaded by a seed script, so it can be wiped and replaced.
- Size: about **20 categories** and **100–200 products**, every product with meaningful variants (Q5, Q6). That is enough to test filters and search properly. The full few hundred products come with real content.
- Demo products are for the private review only. They are replaced with real products and real photos before any real launch.

### 5.2 Out of scope for Stage 1

- Registering a company, buying a domain, trademarks: decided after the review
- Payments (Stripe, WeChat Pay, Alipay, bank transfer), checkout, orders, invoices, tax calculation
- Sending quotes or price lists from the system; wholesale price tiers by quantity
- Emails other than Cognito's built-in verification/reset emails (including alerts for new quote requests: admins check the inbox)
- Shipping, delivery, returns; purchase orders to factories
- A visual design tool or 3D configurator for custom designs (buyers use the request form with images)
- Wishlists, reviews, discount codes, gift cards
- Next.js marketing/landing site
- Phone-number or WeChat login; social login (Google/Apple)
- Exchange rates fetched automatically from an outside service (the admin types them in)
- Hosting inside mainland China

### 5.3 Timeline and priorities (Q8)

**Target:** review in **2–3 weeks** from 2026-12-22 (about 5–12 January 2027). The timing depends on Joe's available time, and the period includes Christmas and New Year.

That is a tight timeline for one developer and this scope. The work is therefore ordered so that the most important parts are always finished first. If time runs short, the review goes ahead with the **Must** items, and the rest follows straight after.

| Priority | What |
| --- | --- |
| **Must** (needed for a useful review) | Catalogue with variants, multi-option filters and keyword search; AU and CN with translations and prices; full guest cart; sign-up and sign-in that keep the cart; admin for categories, products, variants, prices and images; AI demo catalogue and demo notice; deployed on AWS |
| **Should** | Quote and custom design requests with sign-in and the request inbox; suppliers; business details settings; converted pricing mode with exchange rates; buying options per market |
| **Could follow after the review** | Separate `prod` environment (the review can run on `dev`); the second-storefront and new-market tests; testing from inside China |

### 5.4 Stage 1 "done" means

Must:

- [ ] A guest can browse, search (English and Chinese) and filter on several options at once, on a phone and a desktop
- [ ] A guest can switch between AU and CN and see translated text, the right currency and market-specific prices
- [ ] A guest can use the cart fully, and is asked to sign up when trying to check out or submit a request
- [ ] A customer can sign up, verify their email, sign in, and still see what they added to the cart as a guest, in the same browser
- [ ] An admin can create a category and a product with variants, prices, translations and images, publish it, and see it live
- [ ] An admin can switch a product between ready stock and made to order, and the product page updates
- [ ] The AI-generated demo catalogue (Q23) is loaded and the demo notice shows on every page
- [ ] Every team member has an admin account (Q7)

Should:

- [ ] A guest can send a quote request with just an email, in AU and CN
- [ ] A signed-in buyer can send a custom design request with images, in AU and CN
- [ ] An admin can see all requests and change their status
- [ ] Turning a buying option off for one market (e.g. quotes in CN) hides it there, with no code changes
- [ ] An admin can create a supplier and link products to it, and the supplier stays hidden from the public site
- [ ] A market can be switched between manual and converted prices, and a manual price on a product overrides the converted one
- [ ] Business details can be changed in the admin area and appear in the footer, with no code changes

Could follow after the review:

- [ ] A second storefront (e.g. `pets`) can be created as **data only** in a test environment, with no code changes
- [ ] A new market/language (e.g. the US) can be switched on with **config and translation files only**, with no code changes
- [ ] The site loads and works from China without blocked services (tested through a China-based network or testing service; slower speed is acceptable for the MVP)
- [ ] Infrastructure is fully deployed by CDK into separate `dev` and `prod` environments from GitHub

Then:

- [ ] The team has reviewed the MVP and recorded its go/no-go decision in §10

---

## 6. Extensibility requirements (for later stages)

These are not built in Stage 1, but Stage 1 must not block them:

| Future module | What Stage 1 must provide |
| --- | --- |
| Payments | Prices stored as integer minor units (cents/fen) with currency; the price actually charged (manual or converted) worked out on the server; stable product/variant IDs and SKUs; a cart tied to one market/currency; market config listing its payment providers |
| Orders | Cart and product data shaped so an order can copy ("snapshot") prices, exchange rate used, currency, language and items at purchase time. Sign-in is already required to submit, so every order belongs to a customer. |
| Wholesale (B2B) orders | Quote requests stored with items, quantities, market, currency and buyer details, so a quote can later become an order at the agreed price; room for price tiers by quantity; turning quotes on for China is a setting |
| Custom design | Requests stored with their images, so they can become quotes and orders (with deposits) later |
| Business identity | Company name, owners, registration numbers, tax IDs and addresses come from configuration, so the company can be registered anywhere (Q19) |
| Sourcing | Products linked to supplier records, so purchase orders to factories and quality checks can be added later |
| Communications | Customer profile with email, preferred language and marketing consent; events published when key things happen (e.g. `customer.registered`, `quote.requested`) |
| Delivery | Variant weight and dimensions (optional in Stage 1); per-market availability; address model planned for international formats |
| New markets | Market config + translation files; no market-specific code paths outside payment/tax providers |
| New storefronts | Every product, category and cart belongs to a `storeId`; store chosen by subdomain once a real domain exists |
| Country domains | `.com.au` and `.com.cn` (Q15) can both point at the same site, each opening its own market by default; market and language stay in the URL path |
| China phone sign-in | Customer ID is the login system's user ID, so phone-number sign-in can be added without changing customer data (Q14) |
| Bigger catalogue / better search | Search sits behind one module, so a search service can replace the simple built-in one if the catalogue grows a lot (not expected, Q5) |
| Real domain | All site addresses come from configuration, so moving from the free AWS address to the real domain is a config and DNS change only |
| Marketing site (Next.js) | Public catalogue API usable by another frontend; stable product URLs/slugs per language |
| Rebranding | Brand name, logo, colours and domain come from configuration, never hard-coded |

---

## 7. Business assumptions & constraints

- **No business registered yet.** The MVP needs no company, domain or payment account. Real-world setup starts only after a "go" at the review.
- **Business location:** on hold (Q19). The MVP does not depend on it: all business details are configuration. The legal notes in §11 assume an Australian business and must be revisited once this is decided.
- **Suppliers:** factories in Panyu and Meilong (§2.1). The company does not manufacture.
- **Launch markets:** Australia and China (Q20). Other countries, such as the US, can be added later by configuration.
- **Catalogue size (Q5):** about **20 categories** and **a few hundred products**, chosen from factory ranges. Growth to hundreds of thousands is not expected. This lets search and filters run simply and cheaply, without a separate search service.
- **Variants (Q6):** assume every product has meaningful options (metal colour, size, stone, length).
- **Team (Q16):** Jam (product owner, content), her China partner (China market), Joe (developer, Australia market). All three are admins (Q7).
- **Demo content:** the MVP uses AI-generated products, text and images only (Q13, Q23). Jam takes over content, including Chinese, for the real launch.
- **Traffic (estimate):** low. A serverless, pay-per-use setup keeps running costs close to zero until sales start.
- **Budget:** AWS costs should stay low in Stage 1 (expected: a few dollars a month). No domain cost until after the review (Q15: `.com.au` and `.com.cn` later).
- **Brand:** working name `homie-store`. Logo and final name are not decided, so all branding stays in config.
- **Design reference:** Tiffany is a reference for *feel* only (minimal, image-led, premium). The site must not copy their branding, assets or trademarks.

---

## 8. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Doing both retail and B2B spreads the effort thin | Slower progress on each | One shared catalogue; each buying option can be switched off; the review decides which gets payments first |
| AI-generated demo images mistaken for real products, or used for real sales | Misleading buyers; complaints | Demo notice on every page; MVP stays private; replace all AI content with real photos before launch |
| Custom designs promised that a factory can't make, or below its minimum order | Unhappy buyers | The form says a request is not an order; admin confirms with a factory before quoting |
| 2–3 week target for one developer, over the holidays (Q8) | Review delayed, or rushed quality | Must/Should/Could order in §5.3; review can go ahead with Must items; keep the "out of scope" list strict |
| Guests leave when asked to sign up | Fewer requests and orders | Quote requests need no account; sign-up only for custom designs and orders; the cart and form contents are kept through sign-up; short sign-up form |
| Spam through the guest quote form | Junk in the request inbox | Rate limits per email and per IP, a hidden "honeypot" field, no file uploads for guests; admins can mark requests as spam |
| Buyers go straight to the factory | Lost sales and margin | Suppliers never shown publicly; own product photos and names where possible; offer quality checks, combined shipping and service |
| Quality differs between factories or batches | Complaints, returns, damaged reputation | Order samples first; quality check before shipping; record each supplier's results |
| Factory designs copy famous brands | Legal action, goods seized at customs, payment accounts closed | Only list designs the factory has the right to sell; no look-alikes of known brands |
| Fashion jewellery fails safety limits in a market (e.g. lead, cadmium, nickel) | Goods refused or recalled | Ask factories for test reports; check the rules for each market before selling there (§11) |
| Wrong material descriptions (plated sold as "gold") | Fines, refunds | Material and plating are required product fields; Jam reviews wording |
| Jewellery- or market-specific logic leaks into the core | Hard to add pets or new markets later | Category-driven attributes and market config; the "data/config only" acceptance tests |
| China selling setup is more complex than expected | China launch delayed | Decide the business location and China model early (Q12, Q19); China does not block other markets |
| Site slow or partly broken in China | Lost Chinese buyers | No Google services; self-hosted fonts; test from China; consider a China CDN or China hosting later |
| Translation quality (especially Chinese for a premium brand) | Brand looks cheap | AI-generated text only for the MVP; Jam writes and reviews all zh-CN content before launch (Q13) |
| Converted prices look odd or drift with exchange rates | Prices look untidy or change unexpectedly | Rates set by the admin, not live; rounding rules per market; manual prices override (Q11) |
| SEO weak for a single-page app | Less organic traffic | Accepted for now; Next.js landing site in Stage 5 |
| Product photography quality | A premium look depends on it | AI-generated images for the MVP; plan consistent, real photos before launch |
| Brand/domain not decided; `.com.au` and `.com.cn` have registration rules | Rework of assets; can't get the domain we want | MVP runs on a free AWS address; everything brand-related lives in config; check domain rules when Q19 is decided (§11) |
| Someone else registers our brand as a trademark in China first | Cannot use our own name in China | File the China trademark (English and Chinese names) early after a "go"; see §11.3 |
| Selling before the business is set up correctly | Fines, tax problems, payment accounts frozen | No real sales from the MVP; follow §11 before taking payments |

---

## 9. Open questions

All questions are answered except **Q19 (on hold)**, which Q16's legal structure also waits on.

| # | Question | Who decides | Answer |
| --- | --- | --- | --- |
| Q1 | Single seller or marketplace? | Jam | ✅ **Single seller.** The company is the only seller; factories are not shown. |
| Q2 | Can guests add to cart without an account? | Jam | ✅ **Yes, fully**, to get a feel for prices. Guests can also **send quote requests**. Sign-up is required to place an order or send a custom design request. |
| Q3 | Should stock levels be tracked in Stage 1, or only "in stock / made to order"? | Jam | ✅ Tracked for ready-stock items only (see Q21) |
| Q4 | Is keyword search needed in Stage 1? | Jam | ✅ **Yes**, in English and Chinese |
| Q5 | Expected number of products and categories at launch? | Jam | ✅ About **20 categories** and a few hundred products; not expected to reach hundreds of thousands |
| Q6 | Do jewellery items need variants (ring size, metal, chain length) or is each item unique? | Jam | ✅ **Assume every item has meaningful variants**, used in demo data and multi-option filters |
| Q7 | Who will manage products day to day? | Jam | ✅ **All starting team members** (Jam, her China partner, Joe) |
| Q8 | Target date for the MVP review? | Jam & Joe | ✅ **2–3 weeks** from 2026-12-22 (about 5–12 Jan 2027), depending on Joe's time; see §5.3 |
| Q9 | Should Stage 1 be public, or private? | Jam | ✅ **Private:** a demo for the team, on an unpromoted AWS address. |
| Q10 | Which markets are switched on at launch? | Jam & partner | ✅ **AU and CN** (see Q20) |
| Q11 | Are prices set manually per market, or converted by exchange rate? | Jam | ✅ **Allow both:** pricing mode per market; manual prices override converted ones |
| Q12 | China selling model? | Jam & partner | ✅ **Retail and wholesale both on** for China in the MVP, since China is a large wholesale market. Each option can be turned off per market by a setting. The legal route still depends on Q19. |
| Q13 | Who writes and reviews the Chinese translations of product content and site text? | Jam | ✅ **Jam, long term.** For the MVP, AI-generated content written to fit the business. |
| Q14 | Do Chinese customers need phone-number or WeChat login at their launch, or is email OK at first? | Jam | ✅ **Email first.** Phone-number sign-in for China later. |
| Q15 | Brand name and domain? | Jam & partner | ✅ **`.com.au` and `.com.cn`**, later. The MVP uses a free AWS address. Brand name still to choose. |
| Q16 | Who is in the business, and in what structure? See §11.3. | Team | ✅ **Team:** Jam, her China-market partner, and Joe (Australia market). ⏸️ Legal structure waits for Q19. |
| Q17 | Who owns the business? | Team | ✅ The three team members (Q16). Names, shares and roles are not urgent: they are configurable business details for the MVP. |
| Q18 | Who are the buyers: businesses (wholesale/OEM), individual shoppers (retail), or both? | Jam & partner | ✅ **Both.** Allow and plan for both. |
| Q19 | Where will the company be registered: Australia, mainland China, Hong Kong or elsewhere? This changes tax, payments and how we can sell in China. | Jam & partner, with an accountant | ⏸️ **On hold** during the MVP. Left open; business details are configurable. |
| Q20 | Which countries matter most? | Jam & partner | ✅ **Australia and China.** Others (e.g. the US) later by configuration. |
| Q21 | Will we buy and hold stock, or order from the factory only after a buyer orders? | Jam & partner | ✅ **Flexible:** each product is ready stock or made to order, switchable (§2.3) |
| Q22 | Fine jewellery (Panyu) and fashion jewellery (Meilong): one storefront or two? | Jam & partner | ✅ **One shop** with a range of options, demo products, and **custom design** requests (§2.2) |
| Q23 | What sample products and images does the MVP use? | Jam | ✅ **AI-generated demo content** (products and images) for the MVP |

---

## 10. Decisions log

| Date | Decision |
| --- | --- |
| 2026-12-22 | Single-seller, self-managed store, not a marketplace (Q1) |
| 2026-12-22 | Platform supports AU, US and CN markets: translatable UI, per-market currency/prices, Stripe for AU/US and WeChat Pay/Alipay for CN (Stage 2) |
| 2026-12-22 | SEO not a Stage 1 goal; store built with React 18 (Vite); Next.js landing site planned for later |
| 2026-12-22 | Working name `homie-store` |
| 2026-12-22 | Roles: Jam is product owner, Joe is developer |
| 2026-12-22 | Business is a sourcing/trading company: products come from factories in Panyu and Meilong; the company does not manufacture |
| 2026-12-22 | Team: Jam (product, content), her China-market partner, Joe (developer, Australia market); all are admins (Q7, Q16, Q17) |
| 2026-12-22 | Target buyers in China and overseas |
| 2026-12-22 | No company, domain or payment account before the MVP review; MVP runs privately on a free AWS address (Q9, Q15) |
| 2026-12-22 | Sell to both businesses and individual shoppers: cart, quote requests and custom design requests (Q18, Q22) |
| 2026-12-22 | Launch markets: Australia and China; US kept as switched-off configuration (Q10, Q20) |
| 2026-12-22 | One shop with fine and fashion ranges (Q22) |
| 2026-12-22 | Stock is flexible: ready stock or made to order per product (Q21, Q3) |
| 2026-12-22 | MVP uses AI-generated demo products and images (Q23) |
| 2026-12-22 | Business location on hold; owner and company details configurable (Q17, Q19) |
| 2026-12-22 | Guests use the cart fully and can send quote requests; sign-up is required for orders and custom design requests (Q2) |
| 2026-12-22 | Keyword search (EN and ZH) and multi-option filters in Stage 1; every product has variants; about 20 categories and a few hundred products (Q4, Q5, Q6) |
| 2026-12-22 | Pricing per market: manual or converted by an admin-set exchange rate; manual overrides (Q11) |
| 2026-12-22 | China: retail and wholesale both on in the MVP; every buying option can be turned off per market (Q12) |
| 2026-12-22 | Jam maintains content long term; MVP uses AI-generated content (Q13) |
| 2026-12-22 | Email sign-in first; China phone-number sign-in later (Q14) |
| 2026-12-22 | Domains later: `.com.au` and `.com.cn` (Q15) |
| 2026-12-22 | MVP review target: 2–3 weeks, about 5–12 January 2027 (Q8) |
| 2027-01-01 | The cart is kept in the browser, one per account and market, and not across devices. Few shoppers need that early on, and it keeps the system simpler |
| *(at review)* | Go / no-go, business location and structure (Q16, Q19), which part of Stage 2 comes first |

---

## 11. Markets: key differences and how to get set up

> ⚠️ **General information, not legal or tax advice.** Written while planning in December 2026. Rules, thresholds and fees change often, especially US import tariffs and China's cross-border rules. Figures marked *(verify)* must be checked against the official sources in §11.5. Get an accountant's advice before registering anything.

> 🔄 **Revisit after the review.** This section was written when the plan was an **Australian business selling retail** to AU, US and Chinese shoppers. After Jam's update (§2) the business may be registered elsewhere (Q19), may sell mainly to businesses (Q18), and buys its goods in China. Changes already known:
>
> - **China:** the "cross-border" column below covers goods shipped **into** China from abroad. Goods bought from Guangdong factories and sold to buyers in China are **domestic sales** (see §3).
> - **Exporting from China:** goods leave China through Chinese export customs. A mainland Chinese company can usually export directly (the old foreign-trade registration step was removed in 2022) and may get VAT export refunds *(verify)*. A Hong Kong company is a common choice for trading businesses *(verify with an accountant)*.
> - **B2B sales:** business buyers usually pay their own import duties. Delivery terms are agreed with standard Incoterms (e.g. FOB, DDP). Most consumer law does not apply to business buyers, but contract terms do.
> - **Product safety limits** apply in each destination, especially to plated or base-metal fashion jewellery: for example, lead limits for children's jewellery in the US (CPSIA) and Australia, California Prop 65 warnings (lead, cadmium), and EU limits on nickel, lead and cadmium (REACH) *(verify per market)*.
> - **Markets are now Australia and China first (Q20),** so Phase C (US) moves to later.
> - **Domains (Q15):** a `.com.au` needs an Australian business number (ABN or ACN) or Australian trademark. A `.com.cn` needs real-name verification, usually by a Chinese company *(verify)*. Hosting a site inside mainland China also needs an ICP filing. Both domains therefore depend on Q19.
> - **Team (Q16):** three people. Joe focuses on Australia and Jam's partner on China. This may suggest one business in each country later; ask the accountant.
> - The **Phase A–D steps** below still apply if the company is Australian. If not, an accountant should redo them for the chosen location.

### 11.1 Where we are starting from

The team (Jam, her China partner and Joe) has **no registered business yet**, and they will decide on registering only after the MVP review. If they register in Australia, nearly everything depends on first having an **Australian business identity** (an ABN):

- payment providers (Stripe, WeChat Pay/Alipay through Stripe) need a verified business,
- a `.com.au` domain needs an ABN or ACN,
- tax registration (GST) is tied to the ABN,
- trademarks should be owned by the business.

For an Australian business the order is: **set up in Australia → sell in Australia → add the US → add China.** The US and China do **not** need their own local companies for cross-border online selling from Australia (but see the note above on domestic sales in China).

### 11.2 Key differences at a glance

| Topic | 🇦🇺 Australia | 🇺🇸 United States | 🇨🇳 China (cross-border) |
| --- | --- | --- | --- |
| **Local business needed?** | Yes: an ABN (sole trader or company) | No. Sell from the Australian business. A US company (LLC) is optional later. | No, for cross-border selling. A Chinese company is needed only to host the site in China, get a commercial ICP licence or open domestic payment accounts. |
| **Tax on sales** | GST 10%. Must register once turnover reaches **A$75,000 a year**; optional below that. | No national sales tax. Each state has its own. A remote seller must register and collect tax in a state only after passing that state's threshold, **commonly US$100,000 a year** *(verify per state)*. | The buyer pays import taxes (customs duty, VAT and, for jewellery, consumption tax). Under the official cross-border e-commerce (CBEC) scheme, buyers get reduced rates within personal limits of **RMB 5,000 per order and RMB 26,000 a year** *(verify)*. |
| **How prices are shown** | Must **include GST** | Shown **before tax**; tax added at checkout | Show the **final price** the buyer pays |
| **Consumer law** | Australian Consumer Law: guarantees, refunds for major faults, no misleading claims | FTC rules on truthful advertising and refund terms, plus state laws | Chinese consumer protection law. Shoppers expect easy returns, usually **7-day no-reason returns**. |
| **Privacy law** | Privacy Act 1988. Most businesses under A$3m turnover are exempt today, but reforms are coming. Follow it anyway. | No single national law. California requires a posted privacy policy for any site Californians use (CalOPPA). Larger laws (CCPA) apply only above big thresholds. | **PIPL** applies to us even from overseas when selling to people in China: a Chinese privacy notice, consent, and **separate consent to send data overseas**. Transfers needed to complete a purchase avoid the heaviest approval steps. |
| **Marketing messages** | Spam Act 2003: consent plus an unsubscribe link | CAN-SPAM: unsubscribe link, real postal address, honest subject lines | Consent needed. WeChat matters more than email for marketing. |
| **Jewellery-specific rules** | Claims about metal purity (e.g. "18ct"), gemstones and lab-grown vs natural must be accurate. Selling **second-hand** jewellery may need a state second-hand dealer licence. | **FTC Jewelry Guides** set how to describe gold/silver/platinum, gems and lab-grown diamonds; the Gold and Silver Stamping Act covers purity marks | Precious metal marks follow Chinese national standards (e.g. GB 11887). Check the products qualify for the CBEC scheme. |
| **Payments** | Stripe, paid out in AUD | Stripe from the Australian account, charging in USD | WeChat Pay and Alipay through a cross-border provider (e.g. Stripe) *(verify eligibility)* |
| **Getting goods to customers** | Domestic shipping | International shipping plus US customs. The US ended duty-free entry for low-value parcels in 2025 and tariffs change often *(verify)*. Decide whether we or the customer pay duties. | Must clear Chinese customs: through a logistics partner registered for CBEC (recommended), or as personal postal parcels (buyer may pay tax; more delays) |
| **Website access** | No issues | No issues. Accessibility lawsuits are common in the US, so the WCAG target matters. | A site hosted outside China works but can be slow. No Google services. Hosting inside China needs an ICP licence and a Chinese company. |
| **Trademark** | IP Australia | USPTO (can extend from the Australian filing via the Madrid Protocol) | CNIPA. China is **first-to-file**: whoever registers first owns the name there. File early, in English **and** Chinese characters. |
| **Overall difficulty** | 🟢 Low | 🟡 Medium | 🔴 High |

### 11.3 Step-by-step setup path

#### Phase A: Foundation (after a "go" at the MVP review)

1. **Decide where to register (Q19) and the structure (Q16).** The team is decided: three people (Q16, Q17). For an Australian business:

   | Structure | Cost to start | Good for | Watch out |
   | --- | --- | --- | --- |
   | Sole trader | Free (ABN) | One owner, cheapest start, can convert later | Owner is personally liable; profits taxed as personal income |
   | Partnership | Free (ABN) | Several owners, simple | Each partner is liable for the business's debts |
   | Company (Pty Ltd) | ~A$600 ASIC fee plus a yearly fee *(verify)* | Several owners, limited liability, overseas growth, looks more established to payment providers and partners | More paperwork: company tax return, director duties, director ID |

   *Suggested:* with three owners and sales in two countries, a **company** (in Australia, a Pty Ltd) is the usual choice. A partnership is cheaper to start, but each partner is liable for the business's debts. One session with an accountant before choosing is worth the cost.
2. **Get an ABN** (free at abr.gov.au). For a company: register it with ASIC first to get an ACN, then get the ABN. Directors also need a **director ID**.
3. **Register the business name** with ASIC if trading under a name like "homie-store" that isn't the owner's own name or the company name.
4. **Register domains:** the `.com.au` (needs the ABN/ACN) and the `.com` (Q15). Then move the site from the free AWS address to the real domain.
5. **Trademarks:** search, then file in Australia. If China is a real goal, file in China **early** (English and Chinese names). The US can follow.
6. **Business bank account** and bookkeeping software (e.g. Xero, MYOB). Keep business and personal money separate from day one.
7. **Insurance:** public and product liability, and cover for stock (jewellery is high value).
8. **Website legal pages:** Privacy Policy, Terms of Sale, Refunds & Returns (matching Australian Consumer Law), Shipping Policy.
9. **Supplier agreements:** written terms with each factory on prices, minimum orders, quality, delivery times, and keeping our buyers' designs and details private.

#### Phase B: Before taking payments in Australia (Stage 2)

1. **GST:** register now if turnover is expected to reach A$75,000. Registering voluntarily earlier lets you claim back GST on costs, but adds quarterly reporting (BAS).
2. **Stripe account** in the business's name, with identity checks completed.
3. **Tax records:** set up for income tax (a personal return for a sole trader, a company return for a Pty Ltd) and BAS if registered for GST.
4. **Check product descriptions** for metal, purity, plating, gems and lab-grown vs natural. They must be accurate.

#### Phase C: Opening to the US

1. Turn on USD in Stripe. Consider a USD balance or account to reduce currency conversion fees.
2. Add US prices (shown before tax) in the admin area.
3. **Track sales by US state.** Use a tool such as Stripe Tax to warn when a state threshold is close, then register and start collecting tax in that state.
4. **Check current import duties and tariffs** for jewellery made in China and shipped to the US (tariffs on Chinese-made goods change often). Decide who pays: us (simpler for the customer, "delivered duty paid") or the customer on delivery. Pick a carrier that handles US customs.
5. Review product wording against the **FTC Jewelry Guides**.
6. Make sure the privacy policy covers US visitors and marketing emails meet CAN-SPAM.
7. **Australian tax side:** US sales count as Australian business income. Sales exported overseas are generally GST-free. Confirm both with the accountant.
8. File a US trademark when the brand is growing there.

#### Phase D: Opening to China

1. **China trademark** in English and Chinese characters (ideally filed back in Phase A).
2. **Selling model (Q12):** domestic sales through a Chinese company or platforms, or cross-border from outside China. Goods made in China and sold in China are normally domestic sales.
3. **Payments:** a Chinese company uses its own WeChat Pay/Alipay merchant accounts. From outside China, confirm Stripe (or another licensed cross-border provider) can turn on WeChat Pay and Alipay for our business.
4. **Chinese legal pages:** privacy notice with PIPL consent (including separate consent to send data overseas), Terms of Sale, and a returns policy that meets Chinese shoppers' expectations.
5. **Native-speaker review** of all Chinese content (Q13).
6. **Customer service** on a channel Chinese buyers use (WeChat).
7. **Test the site from inside China** before launch.
8. *If China grows significantly:* consider hosting in China (ICP licence) or selling through platforms (e.g. Tmall, JD, 1688). This is a separate business decision, outside this plan.

### 11.4 Who can help

| Adviser | For | When |
| --- | --- | --- |
| Accountant (with China trade experience) | Where to register, business structure, GST/VAT, tax on overseas sales | **Phase A, first** |
| Business lawyer (or reputable templates) | Terms of Sale, privacy policy, refund policy, supplier agreements | Phase A |
| Trademark attorney | Australian, Chinese and US filings | Phase A |
| Freight forwarder / customs broker | Export from China, US and other imports, duties, paperwork | Phases C–D |
| Quality inspection service | Checking goods at the factory before shipping | From the first real order |
| China e-commerce consultant | Domestic selling setup, payments, PIPL | Phase D (if Q12 goes ahead) |

**Free help in Australia:** business.gov.au (guides and checklists) and Austrade (export advice; check eligibility for the Export Market Development Grants).

### 11.5 Official sources

- **Australia:** business.gov.au · abr.gov.au (ABN) · asic.gov.au (companies, business names) · ato.gov.au (GST, income tax) · ipaustralia.gov.au (trademarks) · accc.gov.au (consumer law) · oaic.gov.au (privacy) · austrade.gov.au (exporting) · productsafety.gov.au (product safety)
- **United States:** ftc.gov (Jewelry Guides, CAN-SPAM) · cbp.gov (customs and duties) · cpsc.gov (children's product safety) · each state's revenue department (sales tax) · uspto.gov (trademarks)
- **China:** customs.gov.cn (import and export rules) · cnipa.gov.cn (trademarks) · cac.gov.cn (personal information and data export rules)

---

## 12. Sign-off

- [ ] MVP scope agreed — Jam (product owner)
- [ ] MVP scope agreed — Jam's China partner (China market)
- [ ] MVP scope agreed — Joe (developer)
