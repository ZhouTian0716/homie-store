# Shopify or our own store?

> For Jam, her China partner and Joe, to help with the go / no-go review in the [Business plan](../Business/Business-Plan.md).
> Shopify prices and features checked on 26 December 2026. They change often, so check again before deciding.

## Short answer

- **Shopify covers most of the Australian retail side today:** products, cart, checkout, payments, orders, refunds and basic wholesale.
- **It doesn't solve selling inside China.** Neither does our own build. That depends on where the company is registered (Q19), not on software.
- **Our own store fits best** if quote requests, custom designs and private factory sourcing are the heart of the business.
- **Our biggest future cost is not the website.** It is everything after "Pay now", plus relying on one developer.

**Recommendation:** finish the MVP for the review, but don't start Stage 2 (checkout and payments) until we have tried Shopify with about 10 real products and chosen a path. If the first goal is to sell to Australian shoppers soon, Shopify is the better start.

## What each approach is called

| Approach                             | Meaning                                                                             | Examples                  |
| ------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------- |
| **Hosted platform (SaaS)**           | Rent a ready-made shop. The provider runs everything.                               | Shopify, BigCommerce      |
| **Headless commerce**                | Our own website in front, a rented platform behind it for cart, checkout and orders | Our React site + Shopify  |
| **Open-source platform**             | Free shop software that we host and change ourselves                                | Medusa, WooCommerce       |
| **Custom-built, self-managed store** | We write and run the shop ourselves                                                 | **What we are doing now** |

Ours is "self-managed" but not fully "self-hosted": AWS looks after the servers, database and sign-in service. We look after the shop software.

## Compared against our plan

| What we need                                               | Shopify                                                                                              | Our own store                         |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **Products, variants, stock**                              | ✅ Ready                                                                                             | 🔨 To build (Stage 1)                 |
| **Checkout, orders, refunds**                              | ✅ Ready                                                                                             | 🔨 To build (Stage 2)                 |
| **Emails, shipping, discounts**                            | ✅ Mostly ready; apps for the rest                                                                   | 🔨 To build (Stages 3–5)              |
| **English and Chinese, AUD and CNY prices**                | ✅ Supported, including fixed prices per market                                                      | ✅ Designed in, exactly as we want it |
| **Wholesale: minimum quantities, price breaks, pay later** | ✅ On Basic and above, with up to 3 price catalogues. Deposits and a price list per buyer need Plus. | 🔨 To build, with no plan limits      |
| **Guests request a quote**                                 | 🟡 Draft orders and invoices are built in; the request form usually needs an app                     | ✅ Designed for our process           |
| **Custom design requests with images**                     | 🟡 An app or custom work                                                                             | ✅ Designed for our process           |
| **Private suppliers, factory orders, quality checks**      | 🟡 Apps or a separate system                                                                         | ✅ Can be built in (Stage 4)          |
| **Look and feel**                                          | 🟡 Themes are flexible; changing the main checkout pages needs Plus                                  | ✅ Full control                       |
| **A second shop (e.g. pets)**                              | 🟡 Usually another store and subscription                                                            | ✅ Planned as data only               |
| **Security, updates, uptime**                              | ✅ Shopify's job                                                                                     | ⚠️ Our job                            |
| **Leaving later**                                          | 🟡 Products and customers export; theme and apps don't move                                          | ✅ We own the code and data           |

✅ covered · 🟡 partly, or with extra cost · 🔨 we must build it · ⚠️ ongoing responsibility

**Where we are now:** hosting, deployment, sign-in and the start of the admin area exist. The catalogue, cart, quotes and checkout do not, so changing direction now costs far less than it will after Stage 2.

## Cost

Shopify Australia, in A$:

| Plan     | Per month, paid yearly | Per month, paid monthly | Online card fee (Australian cards) | Extra fee if we don't use Shopify Payments |
| -------- | ---------------------- | ----------------------- | ---------------------------------- | ------------------------------------------ |
| Basic    | $42                    | $56                     | 1.7% + 30¢                         | 2%                                         |
| Grow     | $114                   | $149                    | 1.55% + 30¢                        | 1%                                         |
| Advanced | $431                   | $575                    | 1.35% + 30¢                        | 0.6%                                       |
| Plus     | —                      | from $3,700             | 1.15% + 30¢                        | 0.2%                                       |

Overseas cards cost 3.2–3.5% + 30¢. Paid apps and themes are extra.

Our own store costs a few dollars a month on AWS at today's traffic, plus card fees to Stripe once we take payments. **The real cost is Joe's time**, both to build it and to look after it every year. Basic costs about $504 a year, so saving the subscription is not a good reason to build our own. Fit and control are.

## China

| Question                                                    | Shopify                                                                                                                 | Our own store                                                                                           |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Can Chinese shoppers pay an Australian company?**         | Yes. Shopify Payments Australia offers Alipay and WeChat Pay.                                                           | Yes, through Stripe. Its WeChat Pay is for retail sales only, not wholesale.                            |
| **Can a mainland Chinese company sell to buyers in China?** | Not with Shopify Payments: it is invitation-only there and excludes domestic sales. Another payment provider is needed. | Yes, but we must connect WeChat Pay and Alipay merchant accounts ourselves.                             |
| **Is the site fast in China?**                              | Not reliably, and we can't change where it is hosted                                                                    | Not reliably today. We could move to hosting in China, which needs a Chinese company and an ICP filing. |

Many Chinese buyers use WeChat, 1688, Tmall or Douyin rather than a separate website. For China, the sales channel may matter more than this decision.

## Our main pain points if we keep building

Most serious first:

1. **One developer.** If Joe is busy, ill or leaves, fixes stop. A Shopify shop can be run without a developer, and Shopify experts are easy to hire.
2. **Money edge cases.** Failed or double payments, partial refunds, chargebacks, two people buying the last item, GST and invoices. These take longer than the checkout page itself, and mistakes cost real money.
3. **Everything staff need after a sale.** Packing, shipping labels, tracking, returns, order changes, reports and accounting. Shopify and its apps already do most of this.
4. **Time to first sale.** Each month spent building standard shop features is a month without learning what buyers want.
5. **Security and privacy.** Customer data, admin accounts, fraud and updates are ours to handle. Using Stripe's checkout keeps card numbers off our systems, which removes the worst part.
6. **No app store.** Reviews, email marketing, Google Shopping and Instagram selling each become a small project.
7. **Being found on Google.** Our current site type is weak for search. The plan fixes this with a separate site in Stage 5.

The pain points with Shopify are different: fees that grow with sales and apps, limits on checkout and wholesale below Plus, a quote and custom design process split across apps, and rules we don't control.

## Options

| Option                                 | Good if                                                                        | Main downside                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| **A. Shopify only**                    | We want to sell retail in Australia soon                                       | Quotes and custom designs fit less well; most of our code is dropped    |
| **B. Our website + Shopify behind it** | We want our own design and quote process, but not to build checkout and orders | Two systems to connect; the main checkout pages still look like Shopify |
| **C. Keep building our own**           | Quotes, custom designs and sourcing are the main business                      | All the pain points above                                               |

If we choose C, we should buy the hard parts rather than build them: Stripe for checkout, invoices and tax, plus ready-made services for shipping and accounting.

## Questions for the review

1. Will most income in the first year come from **retail orders** or from **quotes and custom designs**? Retail points to A or B, quotes to C.
2. How soon do we need the first real sale? Within a few months points to A.
3. How many hours a week can Joe give this for the next two years, including support after launch?
4. Who fixes the shop if Joe is away for a month?
5. Will the company be Australian, Chinese or both (Q19)?

**Cheap test before the review:** set up a Shopify trial with about 10 products in both languages, a wholesale price and a quote request. Give it two or three days, then write down what didn't fit. If the list is short, choose A or B.

## Sources

- Shopify: [Australian prices](https://www.shopify.com/au/pricing), [wholesale features by plan](https://help.shopify.com/en/manual/b2b/getting-started/plan-features), [payment methods in Australia](https://help.shopify.com/en/manual/payments/shopify-payments/supported-countries/australia/payment-methods), [requirements in China](https://help.shopify.com/en/manual/payments/shopify-payments/supported-countries/china/requirements), [prices per market](https://shopify.dev/docs/apps/build/markets), [checkout changes by plan](https://www.shopify.com/il/enterprise/blog/checkout-extensibility-winter-editions)
- Stripe: [WeChat Pay](https://docs.stripe.com/payments/wechat-pay), [Alipay](https://docs.stripe.com/payments/alipay)
- Site speed in China: [Chinafy](https://www.chinafy.com/blog/why-your-shopify-store-isnt-working-in-china-and-how-to-fix-it) (sells a fix for this, so not neutral)
- Points about apps, second stores, exports and pain points are general industry knowledge, not checked against a source. The Shopify trial will test the ones that matter to us.
