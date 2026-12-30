# Payment plan: Australia first, with Stripe

> Draft for review, 2026-12-31. Nothing here is built yet. Builds on [Tech-Stack.md §3.7](../Tech-Stack.md) and [halfway-decisions.md](../../general-docs/halfway-decisions.md). Not legal or tax advice.

## 1. Scope

| First release                                     | Later                                              |
| ------------------------------------------------- | -------------------------------------------------- |
| Australia, AUD, delivery within Australia         | China (Alipay, WeChat Pay), other markets          |
| Cards, Apple Pay and Google Pay                   | **PayTo, right after cards (§5).** Then bank transfer, invoices, buy now pay later |
| Ready stock, paid in full                         | Made to order, custom designs, deposits            |
| Signed-in customers                               | Wholesale orders made from quotes                  |
| One flat shipping price                           | Carrier rates (see [shipping plan](shipping.md))                  |
| Full and partial refunds by an admin              | Discount codes, gift cards, saved cards            |

**We use Stripe Checkout, the payment page hosted by Stripe.** Card details never reach our systems, and it handles bank security checks (3D Secure). A form inside our own page can come later without changing the database.

## 2. Prerequisites

### Business (Jam and partner)

We can build and test everything in a Stripe sandbox without these. **They block only real payments.** Details are in [Business Plan §11](../../Business/Business-Plan.md).

- [ ] Decide where the company is registered (Q19). This plan assumes Australia.
- [ ] ABN, business bank account, and a Stripe account verified in the business's name
- [ ] GST: register or not? Required from A$75,000 turnover a year. **Until registered, we must not charge GST or issue tax invoices**
- [ ] Real domain and a support email address
- [ ] Pages on the site: terms of sale, refunds and returns, shipping, privacy, contact details with ABN
- [ ] Real products, photos and stock in place of the demo catalogue
- [ ] Someone named to pack orders, answer customers and approve refunds

Good to know:

- **Fees:** 1.65% + A$0.30 for Australian cards, and 3.5% + A$0.30 for international cards (Stripe says this gets lower from 1 April 2027). On a A$7,150 necklace, an Australian card costs about A$118.
- **PayTo is much cheaper:** at most A$3.50 per payment. See §5.
- **We can't pass the fee on.** Card surcharges ended in Australia on 1 October 2026, so prices must cover it.
- **Stripe keeps its fee when we refund.**
- **Anti-money-laundering rules** have covered jewellery dealers since 1 July 2026, but only for sales of A$10,000 or more paid in cash or virtual assets such as crypto. Card and bank payments are outside them. Simplest policy: never accept either.

### Features we need first

| Needed                | Today                                      | Why                                                               |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| Product detail page   | Not built. Cards in the listing link nowhere | Shoppers must choose a variant                                  |
| Cart                  | Not built                                  | It is what gets paid for                                          |
| Delivery address step | One address in the Cognito profile         | Pre-fill from it, let the customer change it, then copy it to the order |
| Shipping price        | Not stored anywhere                        | Must be in the total before paying                                |
| Order pages           | Not built                                  | Customer: my orders. Admin: list, ship, refund                    |

### Technical

- [ ] **Stripe sandbox**, with Stripe's command line tool to test messages locally
- [ ] **Secrets Manager** for the Stripe API key and webhook secret, one pair per environment
- [ ] **Webhook route before `express.json()`** in `app.ts`. Stripe signs the exact raw body, so parsing it first breaks the check
- [ ] **More database permissions.** The API can only read and put today. It also needs `UpdateItem` (stock), `DeleteItem` (cart) and `ConditionCheckItem`
- [ ] **A scheduled job** for abandoned checkouts (§3)
- [ ] **An alarm** when a webhook fails or a paid order can't be processed
- [ ] **A safety lock:** refuse a live Stripe key while the store's `demoMode` is on, so demo products can never be sold

Prod can use a Stripe sandbox too, until the business is ready.

## 3. How a payment works

```mermaid
sequenceDiagram
  actor C as Customer
  participant A as Our API
  participant D as Database
  participant S as Stripe
  C->>A: Pay (variants, quantities, address)
  A->>A: Work out prices, GST and shipping again
  A->>D: Create order and hold stock, together
  A->>S: Create payment page (expires in 30 min)
  A-->>C: Go to Stripe
  C->>S: Pays
  S->>A: Webhook: payment completed
  A->>D: Mark order paid
  S-->>C: Back to our order page
```

Rules:

1. **Never trust prices from the browser.** It sends only variants, quantities and the address. If the total has changed, show the new one before paying.
2. **Only Stripe's webhook, or asking Stripe directly, proves payment.** The "thank you" page does not: customers close tabs, and anyone can open the address.
3. **Webhooks can arrive twice, or in any order.** Save each one's ID in the same transaction as its effect, and skip repeats.
4. **Check the amount and currency** Stripe reports against the order. Also check that the payment status is `paid`: "checkout completed" alone does not mean the money has arrived (§5).
5. **Hold stock when the order is created,** not when it is paid. Otherwise two people can pay for the last ring. 30 minutes is the shortest expiry Stripe allows.
6. **Release the stock once.** Cancelling the order and returning its stock is one transaction, allowed only while the order is `awaitingPayment` and no payment is `processing` (§5).
7. **Expect gaps.** Every 15 minutes, a job finds orders unpaid for over 45 minutes, asks Stripe what happened, then marks them paid, cancels them, or leaves them if the payment is still processing. This covers lost webhooks and crashes.
8. **If money arrives for a cancelled order,** alert an admin to refund it or fulfil it. Never ignore it.

Webhooks to handle: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `refund.created`, `refund.updated`, `refund.failed`, `charge.dispute.created` and `charge.dispute.closed`.

### Order status

```mermaid
stateDiagram-v2
  [*] --> awaitingPayment
  awaitingPayment --> paid: Stripe confirms
  awaitingPayment --> cancelled: expired or failed
  paid --> shipped: admin adds tracking
  shipped --> delivered
  paid --> cancelled: admin cancels and refunds
```

Refunds and disputes are **not** statuses. A delivered order can also be partly refunded, so they are kept in separate fields.

## 4. Database design

### New entities

All go in the existing table. No new index is needed.

| Entity         | PK                        | SK                                      | GSI1 (PK / SK)                                | GSI2 (PK / SK)                      |
| -------------- | ------------------------- | --------------------------------------- | --------------------------------------------- | ----------------------------------- |
| Cart item      | `USER#<sub>`              | `CART#<storeId>#<marketId>#<variantId>` |                                               |                                     |
| Order          | `ORDER#<orderNumber>`     | `META`                                  | `STORE#<storeId>#ORDER` / `<STATUS>#<createdAt>` | `USER#<sub>#ORDER` / `<createdAt>` |
| Payment        | `ORDER#<orderNumber>`     | `PAYMENT#<paymentId>`                   |                                               |                                     |
| Refund         | `ORDER#<orderNumber>`     | `REFUND#<refundId>`                     |                                               |                                     |
| Order event    | `ORDER#<orderNumber>`     | `EVENT#<ulid>`                          |                                               |                                     |
| Stock movement | `STOCK#<variantId>`       | `<ulid>`                                |                                               |                                     |
| Processed key  | `PROCESSED#<source>#<id>` | `META`                                  |                                               |                                     |

Parcels are separate records too: see `Shipment` in the [shipping plan](shipping.md).

One query on `ORDER#<orderNumber>` reads an order with its payments, refunds, shipments and history. GSI1 gives the admin their list by status, and gives the scheduled job its unpaid orders.

**Cart item:** `productId`, `variantId`, `quantity`. **No price:** it is always worked out fresh. Guests keep the same shape in the browser.

**Order:** a frozen copy of the sale. Later product edits never change it.

| Field                                    | Notes                                                                                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------- |
| `orderNumber`                            | Short and random, such as `HJ-7K3M9QXA`. A counter would show everyone how much we sell |
| `storeId`, `marketId`, `locale`, `userId` |                                                                                        |
| `status`                                 | See §3                                                                                  |
| `customer`                               | Name, email and phone as they were                                                      |
| `shippingAddress`                        | As it was                                                                               |
| `lines[]`                                | `lineId`, product and variant IDs, SKU, name, options as text, picture path, quantity, unit price, price source, line total, refunded quantity |
| `subtotal`, `shipping`, `total`          | Money, in cents                                                                         |
| `gst`                                    | Amount and rate included in the total, or null if we were not registered                |
| `seller`                                 | Our legal name and ABN as they were, for the invoice                                    |
| `exchangeRate?`                          | Only for converted prices. Not used in Australia                                        |
| `refundedAmount`                         | Never more than `total`                                                                 |
| `disputeStatus?`                         | Set if the customer's bank challenges the payment                                       |
| `checkoutExpiresAt`                      | When the hold on stock ends                                                             |

Lines live inside the order because they are always read together. Limit an order to 20 different variants: a DynamoDB transaction holds at most 100 records, and each line uses two (stock and its movement).

**Payment:** `provider`, `method` (`card` or `payto`, as Stripe reports it), `amount`, `status` (`pending`, `processing`, `paid`, `failed`, `expired`), the provider's session and payment IDs, `paidAt`, and `fee?` for working out profit. Separate from the order, so deposits and bank transfers fit later without a redesign.

**Refund:** `amount`, `status` (`pending`, `succeeded`, `failed`), `reason`, lines and quantities, whether to restock, the admin's ID, the Stripe refund ID.

**Order event:** who did what and when. Only ever added, never edited.

**Stock movement:** `change` (such as −1), `reason` (`received`, `held`, `released`, `returned`, `corrected`), `location` (`AU`), order number or admin. Explains how the stock number got where it is.

**Processed key:** stops the same thing happening twice, for both a repeated webhook and a double click on "Pay". Deleted automatically after 90 days.

### Changes to what we have

| Where              | Change                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------- |
| Market             | Add `taxRate`, `"0.10"` for Australia                                                         |
| Store              | Add `gstRegistered` to `business`, and per market a shipping price, a `checkout` on/off switch and the `paymentMethods` offered (§5) |
| Market             | Remove `paymentProviders` once `paymentMethods` on the store replaces it. Nothing uses it yet |
| Variant            | `stock` now means **available to sell**: held pieces are already taken off                    |
| Table (CDK)        | Turn on automatic deletion (TTL) with an `expiresAt` field. This does not replace the table   |
| Prod backups       | Already on. Practise one restore before launch                                                |

GST is already inside our prices, so the GST part is `total ÷ 11`, rounded to the cent.

### Traps in our current code

- **An admin save can bring back sold stock.** Editing a variant writes the whole record, including `stock`. If a sale changes `stock` without changing `updatedAt`, an open admin form overwrites it. **So every stock change must also update `updatedAt`.** The admin then gets the existing "someone else changed this" message.
- **Don't store new record types under `PRODUCT#<productId>`.** `getProduct` reads everything there and fails on anything but products and variants. That is why stock movements have their own PK.
- **New fields on Market, Store and Variant must be optional at first,** or existing records fail to load. The seed script does not update records that already exist.
- **SKUs can be duplicated in a rare race** (see [master-notes.md §9](../database-design-notes/master-notes.md)). Orders must refer to `variantId`, never only the SKU.

## 5. Plan B: PayTo, next to cards or instead of them

With PayTo, the customer approves the payment in their own banking app. Stripe supports it on the same Checkout page, so we keep one integration.

**Plan:** launch with cards, but build steps 2 and 3 (§6) so that PayTo can be turned on by a setting.

### Compared with cards

|                      | Cards                            | PayTo                                                                |
| -------------------- | -------------------------------- | -------------------------------------------------------------------- |
| Fee                  | 1.65% + A$0.30 (Australian)      | 1% + A$0.30, at most A$3.50                                          |
| On A$7,150           | A$118.28                         | A$3.50                                                               |
| Highest amount       | We decide (§7)                   | A$10,000 by default, up to A$100,000 if Stripe approves. ANZ, CBA, Westpac and Macquarie refuse agreements over A$25,000 |
| Confirmed            | At once                          | Usually within 60 seconds of approval, sometimes later               |
| Refund               | No extra fee, original fee is lost | A$0.50, takes minutes to days                                      |
| Dispute              | We can send evidence             | **We always lose, with no appeal,** plus A$25                        |
| Who can use it       | Anyone with a card               | Customers of supporting Australian banks, AUD only                   |

Stripe says PayTo works best under A$1,000, so expect some large payments to be refused by banks. **This is the main reason not to rely on PayTo alone.**

### Switching by setting

Each store lists its payment methods per market:

```jsonc
"paymentMethods": {
  "AU": [
    { "method": "card",  "provider": "stripe", "maxAmount": { "amount": 500000,  "currency": "AUD" } }, // example limit
    { "method": "payto", "provider": "stripe", "maxAmount": { "amount": 1000000, "currency": "AUD" } }
  ]
}
```

| We want                            | Change                                                        |
| ---------------------------------- | ------------------------------------------------------------- |
| Cards only (launch)                | List only `card`                                              |
| Both                               | List both. The customer chooses on Stripe's page              |
| PayTo only                         | List only `payto`                                             |
| PayTo only for expensive orders    | Give `card` a lower `maxAmount`, as in the example            |
| Another company for cards (e.g. Eway) | Build a second `PaymentProvider`, then change `provider`   |

- **The API decides, not the browser:** it picks the methods whose `maxAmount` covers the order total and sends exactly those to Stripe. If none fit, the customer is asked to request a quote.
- **Set the methods in our request,** not only in Stripe's dashboard. Otherwise a dashboard change could offer a method we are not ready for.
- **Turning a method off affects new checkouts only.** Payments, refunds and disputes already started must keep working.
- If two methods ever use different providers, the customer has to choose on our page first.

### What PayTo changes in the flow

Cards are simple: completed means paid. PayTo adds a step between, so we need `processing` from day one:

| Stripe says                                | Payment      | Order                     | Stock        |
| ------------------------------------------ | ------------ | ------------------------- | ------------ |
| Checkout completed, status `paid`          | `paid`       | `paid`                    | Stays taken  |
| Checkout completed, status `unpaid`        | `processing` | Stays `awaitingPayment`   | **Still held** |
| `async_payment_succeeded`                  | `paid`       | `paid`                    | Stays taken  |
| `async_payment_failed`                     | `failed`     | `cancelled`               | Released     |
| Checkout expired                           | `expired`    | `cancelled`               | Released     |

- **Never release stock while a payment is `processing`,** even after 45 minutes. Otherwise the piece could be sold twice. Alert an admin if it lasts over 24 hours.
- **Webhooks out of order:** a late "completed, unpaid" must not move a `paid` payment back to `processing`.
- **Never ship while `processing`.** Only `paid` orders appear in the packing list.
- **The order page** shows "We're confirming your payment" and refreshes until it changes. It must not say "thank you, paid" or invite the customer to pay again.
- **A PayTo dispute** is recorded as lost straight away, because it can't be challenged.

### Build now or later

| Build with cards (steps 2–3)                              | Only when turning PayTo on                                  |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| `paymentMethods` setting, with limits                     | PayTo approved on the Stripe account (extra identity checks) |
| `method` and `processing` on payments                     | Wording and PayTo logo at checkout, in both languages       |
| Both `async_payment` webhooks                             | Sandbox tests for approve, refuse and slow confirmation     |
| Scheduled job that leaves `processing` alone              | Dispute and refund wording for admins                       |
| "Confirming your payment" on the order page               | One real PayTo order, bought and refunded                   |

The left column is a small addition now. Adding it later would mean changing live payment code and orders.

## 6. Order of work

| Step                      | What                                                                | Done when                                        |
| ------------------------- | ------------------------------------------------------------------- | ------------------------------------------------ |
| **1. Shop basics**        | Product page, cart for guests and customers                         | A visitor can fill a cart and see the total      |
| **2. Order foundations**  | Entities above, totals and GST, holding and releasing stock         | Tests pass without Stripe                        |
| **3. Stripe in a sandbox** | Checkout, webhook, scheduled job                                   | A test card pays an order on dev                 |
| **4. Running it**         | My orders, admin orders, tracking, refunds, tax invoice             | An admin can handle an order from start to finish |
| **5. Go live**            | Business prerequisites, live keys, one real order bought and refunded | 10 real paid orders                            |
| **6. Turn on PayTo**      | The right-hand list in §5                                           | One real PayTo order bought and refunded         |

Steps 1–4 don't depend on the business being registered.

**Test before going live:** double webhook, double click on "Pay", two buyers for the last piece, price changed during checkout, expired payment, payment arriving after cancellation, declined card, partial refunds adding up to more than was paid, failed refund, a customer opening someone else's order, a payment still processing after 45 minutes, and a payment that fails after processing.

For confirmation emails, Stripe's own receipts are enough at first. Our own come in Stage 3.

## 7. Decisions to make

| # | Question                                              | Suggestion                                                                                       | Who |
| - | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --- |
| 1 | Does the minimum order apply to online shoppers? Some demo products ask for 50 pieces | No. Treat it as wholesale only, and let shoppers buy one                          | Jam |
| 2 | What does shipping cost, and is it free above some amount? | One flat price with tracking and signature. Jewellery is often not insured in the post, so keep order values low at first: see [shipping plan §2](shipping.md) | Jam |
| 3 | Is there a highest amount we accept by card?          | Yes, at first. Above it, offer PayTo (up to its own limit), or a quote and bank transfer, as a stolen card would cost us the piece and the money | Jam |
| 4 | Until when can a customer cancel?                     | Until it is shipped                                                                              | Jam |
| 5 | Do we accept change-of-mind returns?                  | Jam decides. Faulty items must be put right by law                                               | Jam |
| 6 | When do we turn on PayTo?                             | After about 10 card orders have gone smoothly                                                    | Jam & Joe |
| 7 | Handle webhooks directly, or through EventBridge as Tech-Stack §3.7 says? | Directly at first: one transaction, fewer parts. Add EventBridge when emails need it | Joe |

## Sources

Checked on 2026-12-31:

- Stripe: [Australian prices](https://stripe.com/au/pricing), [end of surcharges](https://support.stripe.com/questions/australia-is-removing-card-surcharges-what-stripe-users-need-to-know), [webhooks](https://docs.stripe.com/webhooks), [fulfilment](https://docs.stripe.com/checkout/fulfillment), [limited stock](https://docs.stripe.com/payments/checkout/managing-limited-inventory), [refunds](https://docs.stripe.com/refunds), [PayTo](https://docs.stripe.com/payments/payto), [PayTo fees](https://stripe.com/au/pricing/local-payment-methods)
- ATO: [GST registration](https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/registering-for-gst)
- AUSTRAC: [precious metals, stones and products](https://www.austrac.gov.au/amlctf-reform/reforms-guidance/before-you-start/new-industries-and-services-be-regulated-reform/precious-metals-stones-and-products-services-reform)

Not confirmed: Stripe's fee for a disputed payment in Australia.
