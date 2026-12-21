# Business Plan — Online Store Platform (Working Name: `homie-store`)

> Status: **DRAFT — Stage 0 (planning)**. No code is written until this document and [Tech-Stack.md](../Tech/Tech-Stack.md) are signed off.
> Last updated: 2026-12-22
>
> **Team:** Jam: product owner · Joe: developer

---

## 1. Vision

Build a store we own and manage ourselves, in the style of a premium brand site (e.g. tiffany.com.au), rather than renting a shop on a marketplace or a hosted platform.

- **First vertical:** fine jewellery, served at `jewellery.homie-store.com.au` *(domain not registered yet; see Q15)*.
- **Long term:** the same platform runs other storefronts under the parent domain (e.g. `pets.homie-store.com.au`) without a rewrite. The brand, logo and even the main product category may change, so the platform must not be tied to jewellery.
- **Markets:** built from the start to sell in **Australia, the United States and China**, each with its own language, currency and payment methods.

### Guiding principles

1. **Category-agnostic core.** Jewellery is *data*, not code. The database, API and admin tools treat "jewellery" as just one storefront with its own categories and product attributes.
2. **Market-agnostic core.** Language, currency, prices, tax display and payment methods come from **market configuration**, never hard-coded. Adding a market means adding config and translations, not code.
3. **Stage by stage.** Ship a small, solid Stage 1, then add payments, communications and delivery as separate modules.
4. **Built to extend.** Every Stage 1 decision should leave a clear place to plug in later modules, without reworking what is already live.
5. **Premium feel.** Clean, image-led and fast. Visual quality matters as much as features for a jewellery brand.

---

## 2. Business model & roles

**Confirmed (Q1):** a **single-seller store** that we manage ourselves. Not a marketplace: only the store owner and staff add products. Customers sign up to browse, save a cart and (from Stage 2) buy.

| Role | Who | What they can do |
| --- | --- | --- |
| **Guest** | Anonymous visitor | Browse categories and products, switch market/language, add to a local (browser) cart |
| **Customer** | Signed-up user | Everything a guest can do, plus a saved cart that persists across devices and a profile |
| **Admin** | Store owner / staff | Manage storefronts, markets, categories, products, translations, prices, images, stock and publish status |

---

## 3. Markets

| Market | Language(s) | Currency | Price display | Payment methods (Stage 2) |
| --- | --- | --- | --- | --- |
| **Australia (AU)** | English (en-AU) | AUD | Includes GST | Stripe (cards, Apple Pay, Google Pay) |
| **United States (US)** | English (en-US) | USD | Excludes sales tax (added at checkout) | Stripe (cards, Apple Pay, Google Pay) |
| **China (CN)** | Simplified Chinese (zh-CN) | CNY | Final price shown | WeChat Pay, Alipay |

What this means for the platform:

- **Language:** all site text (buttons, menus, messages) and product content (names, descriptions) can be translated. Customers can switch language and market at any time.
- **Currency & prices:** each product has a **price set per market** by the admin (e.g. A$1,299 / US$849 / ¥5,999), not converted automatically from exchange rates *(Q11)*. Prices then look intentional and stay stable.
- **Availability:** a product can be sold in some markets but not others.
- **One cart = one market.** A cart's currency matches its market. Switching market re-prices the cart and removes items that are not sold there.
- **Payments:** Stripe for AU/US, and WeChat Pay/Alipay for China. The platform supports more than one payment provider, chosen per market. This is built in Stage 2 but designed for now.

### China: important considerations

Selling into China has business and legal steps beyond the software. These must be decided before China goes live (not blocking Stage 1 development):

- **Selling model** *(Q12)*: either
  - **cross-border** from an Australian business, with the site hosted outside mainland China. This is simpler, and Stripe can accept WeChat Pay and Alipay for some non-Chinese businesses (to be verified in Stage 2). Or
  - a **mainland China setup**: a Chinese business entity, direct WeChat Pay/Alipay merchant accounts, an ICP licence, and possibly hosting inside China. Much more work and cost.
- **Site speed and access in China:** some common web services (Google Fonts, Google Analytics, reCAPTCHA, Google Maps) are blocked in China. The site must not depend on them.
- **Personal data:** China's privacy law (PIPL) has rules about Chinese customers' data stored overseas. Get advice before the China launch.
- **Sign-in habits:** Chinese customers often expect phone-number or WeChat login rather than email *(Q14)*.

---

## 4. Stage roadmap

| Stage | Theme | Main features | Status |
| --- | --- | --- | --- |
| **0** | Planning | Business plan, tech stack, data model, wireframes | 🟡 In progress |
| **1** | Foundation: catalogue + accounts + cart + multi-market base | See §5 | ⏳ Next |
| **2** | Checkout & payments | Checkout flow, orders, **Stripe (AU/US)**, **WeChat Pay / Alipay (CN)**, tax handling per market, order history | Later |
| **3** | Communications | Transactional emails (welcome, order confirmation, shipping) in the customer's language, newsletter, contact form | Later |
| **4** | Delivery & fulfilment | Shipping rates per market, international shipping, carrier integration, tracking, returns | Later |
| **5** | Growth | **Next.js marketing/landing site** (for SEO), wishlist, reviews, promotions, analytics, second storefront (e.g. pets), China login options (phone/WeChat) | Later |

The order of Stages 2–5 can change. Payments normally comes straight after Stage 1 because without it the store cannot earn money.

**SEO approach (decided):** SEO is not a Stage 1 goal. The store stays a React 18 single-page app (fastest to build with the team's experience). Later, a separate **Next.js landing site** handles search engines and marketing, and sends visitors into the store.

---

## 5. Stage 1 scope (MVP foundation)

### 5.1 In scope

**Customer-facing (`jewellery.homie-store.com.au`)**
- Home page with hero banner and featured categories/products (content managed by the admin)
- Category pages with product grid, sorting (newest, price) and simple filters (e.g. metal, price range)
- Product detail page: image gallery, description, price in the market's currency, variant picker (e.g. ring size), stock state
- Basic keyword search *(open question Q4)*
- **Market & language switcher** in the header. All site text translatable, with prices and dates formatted per market. Which markets are switched on at launch: see Q10.
- Account: sign up with email, email verification, sign in, sign out, forgot/reset password
- Profile: name, phone (optional), preferred market and language, marketing opt-in flag (stored only; not used until Stage 3)
- Cart: add, update quantity, remove; guest cart kept in the browser and **merged into the customer's saved cart on sign-in**
- Cart shows subtotal in the market's currency. The "Checkout" button shows a "coming soon" message, or is hidden, until Stage 2.
- Responsive (mobile first), accessible (WCAG 2.1 AA target)
- Basic legal pages: Privacy Policy, Terms (placeholder content)

**Admin**
- Admin sign-in (same login system, admin role)
- Manage **storefronts** (just "jewellery" for now)
- Manage **markets**: turn a market on/off, set its currency and languages
- Manage **categories** (nested, e.g. Rings → Engagement Rings) and the **attributes** each category uses (e.g. metal, gemstone, carat)
- Manage **products**: create, edit, archive; draft/published status; variants with SKU and stock quantity; **price per market**; **which markets it is sold in**; **name/description per language**
- Upload and reorder product images
- Admin area itself in English only (Stage 1)

### 5.2 Out of scope for Stage 1

- Payments (Stripe, WeChat Pay, Alipay), checkout, orders, invoices, tax calculation
- Emails other than Cognito's built-in verification/reset emails
- Shipping, delivery and returns
- Wishlists, reviews, discount codes, gift cards
- Next.js marketing/landing site
- Phone-number or WeChat login; social login (Google/Apple)
- Automatic currency conversion
- Hosting inside mainland China

### 5.3 Stage 1 "done" means

- [ ] A guest can browse jewellery categories and products on `jewellery.homie-store.com.au` from a phone and a desktop
- [ ] A guest can switch between the enabled markets/languages and see translated text, the right currency and market-specific prices
- [ ] A customer can sign up, verify their email, sign in, and see the same cart on a second device
- [ ] An admin can create a category and a product with variants, prices per market, translations and images, publish it, and see it live
- [ ] A second storefront (e.g. `pets`) can be created as **data only** in a test environment, with no code changes
- [ ] A new market/language can be switched on with **config and translation files only**, with no code changes
- [ ] The site loads and works from China without blocked services (tested through a China-based network or testing service)
- [ ] Infrastructure is fully deployed by CDK into separate `dev` and `prod` environments from GitHub

---

## 6. Extensibility requirements (for later stages)

These are not built in Stage 1, but Stage 1 must not block them:

| Future module | What Stage 1 must provide |
| --- | --- |
| Payments | Prices stored per market as integer minor units (cents/fen) with currency; stable product/variant IDs and SKUs; a cart tied to one market/currency; market config listing its payment providers |
| Orders | Cart and product data shaped so an order can copy ("snapshot") prices, currency, language and items at purchase time |
| Communications | Customer profile with email, preferred language and marketing consent; events published when key things happen (e.g. `customer.registered`) |
| Delivery | Variant weight and dimensions (optional in Stage 1); per-market availability; address model planned for international formats |
| New markets | Market config + translation files; no market-specific code paths outside payment/tax providers |
| New storefronts | Every product, category and cart belongs to a `storeId`; subdomain → store lookup |
| Marketing site (Next.js) | Public catalogue API usable by another frontend; stable product URLs/slugs per language |
| Rebranding | Brand name, logo, colours and domain come from configuration, never hard-coded |

---

## 7. Business assumptions & constraints

- **Launch market:** Australia first (AUD, prices include GST). US and China are supported by the design and switched on when ready (Q10).
- **Seller:** a single Australian business (the owner). ABN/GST registration is needed before Stage 2. US sales tax and China requirements are reviewed before those markets take payments.
- **Catalogue size (estimate):** under 1,000 products in year 1. *(Q5: please confirm.)*
- **Traffic (estimate):** low to moderate. A serverless, pay-per-use setup keeps running costs close to zero until sales start.
- **Budget:** AWS costs should stay low in Stage 1 (expected: a few dollars a month plus domain costs).
- **Brand:** working name `homie-store`. Logo and final name are not decided, so all branding stays in config.
- **Design reference:** Tiffany is a reference for *feel* only (minimal, image-led, premium). The site must not copy their branding, assets or trademarks.

---

## 8. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Scope creep into payments/delivery during Stage 1 | Delays launch | Keep the "out of scope" list strict; log ideas into later stages |
| Jewellery- or market-specific logic leaks into the core | Hard to add pets or new markets later | Category-driven attributes and market config; the "data/config only" acceptance tests |
| China legal/payment setup is more complex than expected | China launch delayed | Decide the selling model (Q12) early; China does not block the AU launch |
| Site slow or partly broken in China | Lost Chinese customers | No Google services; self-hosted fonts; test from China; consider a China CDN later |
| Translation quality (especially Chinese for a premium brand) | Brand looks cheap | Native speaker reviews all zh-CN text before launch (Q13) |
| SEO weak for a single-page app | Less organic traffic | Accepted for now; Next.js landing site in Stage 5 |
| Product photography quality | A premium look depends on it | Jam to source consistent, high-quality photos early |
| Brand/domain not decided | Rework of assets | Everything brand-related lives in config; buy the domain before the first prod deploy |
| Someone else registers our brand as a trademark in China first | Cannot use our own name in China | File the China trademark (English and Chinese names) early; see §11.3 |
| Selling before the business is set up correctly | Fines, tax problems, payment accounts frozen | Follow the setup steps in §11.3 before each market takes payments |

---

## 9. Open questions (to resolve before Stage 1 sign-off)

| # | Question | Who decides | Answer |
| --- | --- | --- | --- |
| Q1 | Single seller or marketplace? | Jam | ✅ **Single seller**, self-managed store. Not a marketplace. |
| Q2 | Can guests add to cart without an account? *(Proposed: yes, with a browser cart that merges on sign-in)* | Jam | |
| Q3 | Should stock levels be tracked in Stage 1, or only "in stock / out of stock"? | Jam | |
| Q4 | Is keyword search needed in Stage 1, or are category browsing and filters enough? | Jam | |
| Q5 | Expected number of products and categories at launch? | Jam | |
| Q6 | Do jewellery items need variants (ring size, metal, chain length) or is each item unique? | Jam | |
| Q7 | Who will manage products day to day: the owner alone or staff too? | Jam | |
| Q8 | Target launch date for Stage 1? | Jam & Joe | |
| Q9 | Should Stage 1 be public, or private/invite-only until payments are ready? | Jam | |
| Q10 | Which markets are switched on at the Stage 1 launch? *(Proposed: AU live; US and CN built and testable in dev, switched on later)* | Jam | |
| Q11 | Are prices set manually per market (proposed), or converted from AUD by exchange rate? | Jam | |
| Q12 | China selling model: cross-border from the Australian business (simpler), or a mainland China entity and setup? | Jam | |
| Q13 | Who writes and reviews the Chinese translations of product content and site text? | Jam | |
| Q14 | Do Chinese customers need phone-number or WeChat login at their launch, or is email OK at first? | Jam | |
| Q15 | Domain: one `.com` for all markets (e.g. `homie-store.com`), or `.com.au` plus others later? A `.com.au` may look local-only to US/China customers. | Jam & Joe | |
| Q16 | Business structure: sole trader, partnership or company (Pty Ltd)? See §11.3. | Jam | |
| Q17 | Who owns the business: Jam alone, or Jam and Joe together? (This affects Q16.) | Jam & Joe | |

---

## 10. Decisions log

| Date | Decision |
| --- | --- |
| 2026-12-22 | Single-seller, self-managed store, not a marketplace (Q1) |
| 2026-12-22 | Platform supports AU, US and CN markets: translatable UI, per-market currency/prices, Stripe for AU/US and WeChat Pay/Alipay for CN (Stage 2) |
| 2026-12-22 | SEO not a Stage 1 goal; store built with React 18 (Vite); Next.js landing site planned for later |
| 2026-12-22 | Working name `homie-store` |
| 2026-12-22 | Roles: Jam is product owner, Joe is developer |

---

## 11. Markets: key differences and how to get set up

> ⚠️ **General information, not legal or tax advice.** Written while planning in December 2026. Rules, thresholds and fees change often, especially US import tariffs and China's cross-border rules. Figures marked *(verify)* must be checked against the official sources in §11.5. Get an accountant's advice before registering anything.

### 11.1 Where we are starting from

Jam and Joe are two individuals with **no registered business yet**. Nearly everything depends on first having an **Australian business identity** (an ABN):

- payment providers (Stripe, WeChat Pay/Alipay through Stripe) need a verified business,
- a `.com.au` domain needs an ABN or ACN,
- tax registration (GST) is tied to the ABN,
- trademarks should be owned by the business.

So the order is: **set up in Australia → sell in Australia → add the US → add China.** The US and China do **not** need their own local companies for cross-border online selling from Australia.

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

#### Phase A: Australian foundation (now, while Stage 1 is built)

1. **Decide who owns the business (Q17) and its structure (Q16).**

   | Structure | Cost to start | Good for | Watch out |
   | --- | --- | --- | --- |
   | Sole trader | Free (ABN) | One owner, cheapest start, can convert later | Owner is personally liable; profits taxed as personal income |
   | Partnership | Free (ABN) | Two owners, simple | Each partner is liable for the business's debts |
   | Company (Pty Ltd) | ~A$600 ASIC fee plus a yearly fee *(verify)* | Two owners, limited liability, overseas growth, looks more established to payment providers and partners | More paperwork: company tax return, director duties, director ID |

   *Suggested:* if Jam owns it alone and wants the cheapest start, choose **sole trader** and convert later. If Jam and Joe share ownership or plan to grow overseas soon, choose a **Pty Ltd company** from the start. One session with an accountant before choosing is worth the cost.
2. **Get an ABN** (free at abr.gov.au). For a company: register it with ASIC first to get an ACN, then get the ABN. Directors also need a **director ID**.
3. **Register the business name** with ASIC if trading under a name like "homie-store" that isn't the owner's own name or the company name.
4. **Register domains:** the `.com.au` (needs the ABN/ACN) and the `.com` (Q15).
5. **Trademarks:** search, then file in Australia. If China is a real goal, file in China **early** (English and Chinese names). The US can follow.
6. **Business bank account** and bookkeeping software (e.g. Xero, MYOB). Keep business and personal money separate from day one.
7. **Insurance:** public and product liability, and cover for stock (jewellery is high value).
8. **Website legal pages:** Privacy Policy, Terms of Sale, Refunds & Returns (matching Australian Consumer Law), Shipping Policy.

#### Phase B: Before taking payments in Australia (Stage 2)

1. **GST:** register now if turnover is expected to reach A$75,000. Registering voluntarily earlier lets you claim back GST on costs, but adds quarterly reporting (BAS).
2. **Stripe account** in the business's name, with identity checks completed.
3. **Tax records:** set up for income tax (a personal return for a sole trader, a company return for a Pty Ltd) and BAS if registered for GST.
4. **Check product descriptions** for metal, purity, gems and lab-grown vs natural. They must be accurate.

#### Phase C: Opening to the US

1. Turn on USD in Stripe. Consider a USD balance or account to reduce currency conversion fees.
2. Add US prices (shown before tax) in the admin area.
3. **Track sales by US state.** Use a tool such as Stripe Tax to warn when a state threshold is close, then register and start collecting tax in that state.
4. **Check current import duties and tariffs** for jewellery shipped from Australia. Decide who pays: us (simpler for the customer, "delivered duty paid") or the customer on delivery. Pick a carrier that handles US customs.
5. Review product wording against the **FTC Jewelry Guides**.
6. Make sure the privacy policy covers US visitors and marketing emails meet CAN-SPAM.
7. **Australian tax side:** US sales count as Australian business income. Sales exported overseas are generally GST-free. Confirm both with the accountant.
8. File a US trademark when the brand is growing there.

#### Phase D: Opening to China (cross-border model first)

1. **China trademark** in English and Chinese characters (ideally filed back in Phase A).
2. **Payments:** confirm Stripe (or another licensed cross-border provider) can turn on WeChat Pay and Alipay for our business.
3. **Logistics partner registered for CBEC:** confirm the jewellery qualifies, how import tax is collected (often added at checkout and paid by the partner) and delivery times.
4. **Chinese legal pages:** privacy notice with PIPL consent (including separate consent to send data overseas), Terms of Sale, and a returns policy that meets Chinese shoppers' expectations.
5. **Native-speaker review** of all Chinese content (Q13).
6. **Customer service** on a channel Chinese buyers use (WeChat).
7. **Test the site from inside China** before launch.
8. *Only if China grows significantly:* consider a Chinese company or selling through a cross-border marketplace (e.g. Tmall Global, JD Worldwide). This is a separate business decision, outside this plan.

### 11.4 Who can help

| Adviser | For | When |
| --- | --- | --- |
| Accountant | Business structure, GST, tax on overseas sales | **Phase A, first** |
| Business lawyer (or reputable templates) | Terms of Sale, privacy policy, refund policy | Phase A |
| Trademark attorney | Australian, Chinese and US filings | Phase A |
| Freight forwarder / customs broker | US and China shipping, duties, paperwork | Phases C–D |
| China cross-border e-commerce consultant | CBEC setup, payments, PIPL | Phase D (if Q12 goes ahead) |

**Free help in Australia:** business.gov.au (guides and checklists) and Austrade (export advice; check eligibility for the Export Market Development Grants).

### 11.5 Official sources

- **Australia:** business.gov.au · abr.gov.au (ABN) · asic.gov.au (companies, business names) · ato.gov.au (GST, income tax) · ipaustralia.gov.au (trademarks) · accc.gov.au (consumer law) · oaic.gov.au (privacy) · austrade.gov.au (exporting)
- **United States:** ftc.gov (Jewelry Guides, CAN-SPAM) · cbp.gov (customs and duties) · each state's revenue department (sales tax) · uspto.gov (trademarks)
- **China:** customs.gov.cn (cross-border e-commerce import rules) · cnipa.gov.cn (trademarks) · cac.gov.cn (personal information and data export rules)

---

## 12. Sign-off

- [ ] Stage 1 scope agreed — Jam (product owner)
- [ ] Stage 1 scope agreed — Joe (developer)
