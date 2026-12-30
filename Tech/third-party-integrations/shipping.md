# Shipping plan: Australia first

> Brainstorm for review, 2026-12-31. Nothing here is built yet. Works together with the [payment plan](payment.md). Not legal, tax or insurance advice.

## 1. The short version

- **First release: simple and by hand (§2).** Low order values, few orders, no shipping API.
- **The rest of this document is the full picture for later:** insurance, bigger values, shipping software, returns and automation.
- **The database leaves room for all of it (§2),** so growing means adding fields, not redesigning.
- **The biggest thing to know early:** many Australian parcel services refuse jewellery, or exclude it from their cover (§4). Sort out insurance before selling expensive pieces.

## 2. First release: the simple version

### The flow

```mermaid
flowchart LR
  A[Stripe confirms payment] --> B[Order is paid<br/>event saved]
  B --> C[Order appears in<br/>To ship]
  C --> D[Admin posts it and<br/>enters the tracking number]
  D --> E[Order is shipped<br/>event saved]
  E --> F[Customer sees<br/>the tracking link]
  F --> G[Admin marks it<br/>delivered]
```

**Payment confirmed is what starts shipping,** through the saved `paid` event. In the first release, a person reacts to it. Later, code can react to the same event and book the parcel by itself. Nothing before or after that step has to change.

### What we build

- [ ] **Address form at checkout:** name, phone, street, suburb, state, postcode. Australia only
- [ ] **One flat shipping price,** set per market. It can be zero
- [ ] **"To ship" list** in the admin area: orders with the status `paid`, oldest first
- [ ] **"Mark as shipped":** carrier and tracking number. The whole order goes in one parcel
- [ ] **"Mark as delivered"**
- [ ] **Order page for the customer:** status and tracking link

The admin emails the customer by hand at first. Automatic emails come in Stage 3.

### What we do by hand

- Book and pay for the parcel at Australia Post, and tick the extras there. We build nothing for this:
  - **Signature:** A$2.95. Required above A$500, and worth it on every parcel.
  - **Extra Cover:** Australia Post's rules require it for jewellery over A$100. It costs A$2.50 per A$100 after the first A$100, so A$10 for a A$500 piece. Ask at the counter whether it really pays out for jewellery (§4).
- Handle returns: refund in the admin area, check the piece, then correct the stock number.
- When new pieces arrive from China, update the stock number in the existing product form.

### Two rules that keep it safe

1. **A highest order value.** Choose an amount we could afford to lose completely, because a lost parcel may not be covered. Above it, the customer asks for a quote. The payment plan already has this setting: `maxAmount` on each payment method.
2. **Only sell online what is already in Australia** (§6).

### Not in the first release

Insurance policy, photos of parcels, several parcels per order, return labels, live carrier prices, shipping software, delivery webhooks, stock per location, secure couriers.

### Room for later

A shipment is **its own record from the first day,** even though it holds little:

```jsonc
// PK: ORDER#HJ-7K3M9QXA   SK: SHIPMENT#01J...
{
  "shipmentId": "01J...",
  "provider": "manual",
  "status": "shipped",                              // or "delivered"
  "carrier": "Australia Post",
  "trackingNumber": "...",
  "lines": [{ "lineId": "1", "quantity": 1 }],
  "shippedAt": "2027-03-01T02:00:00.000Z"
}
```

**Worth getting right now,** because changing it later means converting old orders:

| Decision                                         | What it allows later                              |
| ------------------------------------------------ | ------------------------------------------------- |
| Shipment is separate from the order              | Several parcels, returns, replacements            |
| It lists which lines and how many                | Sending part of an order                          |
| `provider`, always `manual` for now              | Shipping software next to shipping by hand        |
| Our own status words                             | Changing carrier or software freely               |
| `paid` and `shipped` events saved with the change | Emails, automatic booking, long workflows        |
| `location` on stock movements                    | Stock in several countries                        |

**Safe to add later as optional fields,** with no change to old records:

| Later feature        | Fields to add                                               |
| -------------------- | ----------------------------------------------------------- |
| Insurance            | `declaredValue`, `insurance` (policy, reference, claim)     |
| Signature and photos | `signatureRequired`, `photos` (paths in private storage)    |
| Shipping software    | `service`, `labelPath`, `providerReference`, more statuses  |
| Profit per order     | `cost`                                                      |
| Returns              | `direction`. Without it, the parcel goes to the customer    |

Don't add these fields until something uses them.

## 3. Two separate journeys

```mermaid
flowchart LR
  F[Factory in China] -->|Jam: buy, check, import| W[Our stock in Australia]
  W -->|This plan| C[Customer in Australia]
  C -->|Returns| W
```

| Journey               | Who runs it         | What our system does                                          |
| --------------------- | ------------------- | ------------------------------------------------------------- |
| **China → Australia** | Jam, outside the app | Only records what arrived: which pieces, how many, what they cost |
| **Our stock → customer** | Us, with a carrier | Address, price, parcel, tracking, delivery, returns           |

### For Jam, on importing

- A shipment of jewellery worth **more than A$1,000 is assessed for duty and 10% GST**.
- Duty on Chinese-made goods should be zero under the China–Australia trade agreement, but a shipment over A$1,000 needs **proof of origin**. Ask the factory for it, and confirm with a customs broker.
- GST paid on imports can normally be claimed back only if we are registered for GST. Ask the accountant, as it affects the GST decision in the payment plan.
- Keep the full cost per piece (factory + freight + duty + GST we can't claim). Without it, we can't know our profit.

## 4. Who will carry and cover jewellery?

| Option                               | Carries it?                       | Covers it?                                                                                     |
| ------------------------------------ | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Australia Post**, with Extra Cover | Yes. Jewellery over A$100 must be sent with Extra Cover | **Unclear.** Extra Cover goes up to A$5,000, but its business page says there is no cover for jewellery, gold or precious stones |
| **CouriersPlease**                   | Not confirmed                     | **No.** Precious jewellery is excluded                                                         |
| **Shippit** (books many couriers)    | **No.** Precious metal jewellery is prohibited | **No**                                                                            |
| **DHL Express**                      | Ask. Jewellery needs approval in some countries | Ask. Offers optional cover for the full value of eligible shipments             |
| **Our own "Jewellers Block" policy** | —                                 | **Often yes.** Made for jewellers, and can include parcels sent by post or courier             |

**Suggestion: get a Jewellers Block quote before anything else.** It can also cover the stock where it is stored, and perhaps the trip from China. Marsh, Centrestone and Ardent offer it in Australia (found by search, not compared).

Ask the broker:

- [ ] Which carriers and services are approved? Is Australia Post one of them?
- [ ] What is the highest value per parcel?
- [ ] What must we do: signature, packaging, plain boxes, photos?
- [ ] Is a parcel covered if it is left at the door or collected from a post office?
- [ ] Is it covered at home or in a small office, or do we need a safe or alarm?
- [ ] Are imports from China and customer returns covered?

Extra Cover is also **expensive:** A$2.50 per A$100 after the first A$100. That is A$22.50 on a A$1,000 ring, and A$122.50 at the A$5,000 limit. The A$7,150 necklace is over the limit.

Fashion pieces without precious metals or stones may be easier to send. Check them separately.

## 5. How we ship, once values grow

### Rules for every parcel

- **Signature always, and never left at the door.** It also helps us win a dispute when a customer says nothing arrived.
- **Plain packaging.** No mention of jewellery, and a neutral sender name.
- **Ship only to the address on the order.** Asking to change it after paying is a common fraud trick: cancel, refund and let them order again.
- **Take a photo** of the piece and the packed parcel.
- **Check expensive orders before shipping.** Look at Stripe's risk score, and wait a day above an amount we choose.
- **Plan for a lost parcel being ours to fix.** The customer deals with us, and we claim from the insurer.

### What the customer pays

Launch with **one flat price, set per market**. Free shipping is simply a price of zero, or free above an amount. Live carrier prices at checkout add another service that can fail while someone is trying to pay, and jewellery parcels are all small and light anyway.

## 6. Stock: where is it?

A variant has one `stock` number today, and the Business Plan says ready stock may be "held by us or the factory". An Australian customer could then buy a ring that is still in China.

| Option                                | For                             | Against                                     |
| ------------------------------------- | ------------------------------- | ------------------------------------------- |
| **A. `stock` means "in Australia"** (suggested for launch) | No change to the design | China can't sell its own ready stock online |
| **B. A stock number per location**    | Right for several countries     | More work in admin, cart and checkout       |

**Start with A. Move to B before China's checkout opens.** Pieces at the factory are sold as made to order until they arrive.

To make B easy later, add `location` (`AU`) to every stock movement from the start.

**Receiving stock** can later become its own admin action: choose the variant, enter how many arrived, the batch reference and the cost per piece. It raises `stock` and adds a `received` stock movement, together. Cost is private and never sent to shoppers.

## 7. Technical design

### Our own core, outside services at the edge

Yes: payment and shipping are outside services that we call by API, and that send us events by webhook. Our database stays the source of truth for products, stock and orders.

```mermaid
flowchart LR
  subgraph Ours
    O[Orders, stock, products]
  end
  O <-->|PaymentProvider| P[Stripe]
  O <-->|ShippingProvider| S[By hand, later a shipping service]
```

```ts
interface ShippingProvider {
  id: "manual" | "starshipit";
  createShipment(shipment: ShipmentRequest): Promise<{ trackingNumber: string; labelUrl?: string }>;
  /** Asks the service directly, in case a webhook was lost. */
  getStatus(shipment: Shipment): Promise<ShipmentStatus>;
  handleWebhook(rawBody: Buffer, headers: Record<string, string>): Promise<ShipmentUpdate[]>;
}
```

**Don't write this interface for the first release:** "Mark as shipped" is enough. Add it together with the first shipping service, and make shipping by hand its `manual` version. Keep that version forever, as the way to keep shipping when a service is down.

Webhooks follow the payment rules: check the signature on the raw body, save the event ID or a fingerprint of the message, ignore repeats, expect any order, and check directly when one seems missing.

### Database

The shipment from §2, with every later field:

| Entity   | PK                    | SK                      |
| -------- | --------------------- | ----------------------- |
| Shipment | `ORDER#<orderNumber>` | `SHIPMENT#<shipmentId>` |

| Field                     | Notes                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `lines[]`                 | Which order lines, and how many of each                                                   |
| `status`                  | `preparing`, `shipped`, `outForDelivery`, `delivered`, `problem`, `returned`, `lost`, `cancelled` |
| `provider`, `carrier`, `service`, `trackingNumber` |                                                                  |
| `declaredValue`           | What it is insured for                                                                    |
| `cost`                    | What we paid the carrier, for working out profit                                          |
| `direction`               | `toCustomer` or `fromCustomer`, so a return is the same kind of record                    |
| `shippedAt`, `deliveredAt` |                                                                                          |

- **An order can have several shipments,** even though we launch with one. A ready ring can go now, and a made-to-order one in 25 days.
- **The order becomes `shipped`** when every line has been sent, and `delivered` when every parcel has arrived.
- **Store our own statuses,** and translate each service's words into them. A new service then changes one file.
- **A status never goes backwards by accident:** a late "in transit" must not undo `delivered`.
- **A returned piece is not sellable yet.** Its stock goes up only after someone has checked it.

### Leaving room for event-driven workflows

Do not build them yet, but one habit now makes them easy: **save an order event in the same transaction as every change** (`paid`, `shipped`, `delivered`, `refunded`). The payment plan already includes that record.

| Stage     | How things react to an event                                                                |
| --------- | ------------------------------------------------------------------------------------------- |
| **Now**   | Directly in the API                                                                         |
| **Next**  | DynamoDB Streams passes saved order events to EventBridge. Emails and accounting listen there |
| **Later** | AWS Step Functions runs long processes, such as deposit → factory → quality check → import → delivery |

Sending events from the database, instead of straight from the code, means an event can't be lost between "saved" and "sent".

## 8. Shipping software, when we need it

| Option                        | Verdict                                                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **By hand on the carrier's site** | **Launch.** Free, and works with any carrier the insurer approves                                           |
| **Starshipit**                | **First to try later.** From A$45 a month for up to 100 labels. Has an API, signed webhooks and Australia Post. Ask if it accepts jewellery, and if the cheapest plan includes the API |
| **Australia Post's own API**  | Not yet. Needs a parcel contract with them                                                                       |
| **Shippit**                   | **No** for precious jewellery, which it prohibits                                                                |

**Time to connect one:** about 20 parcels a week, or when typing mistakes start to cost us. This number is a guess, so adjust it.

## 9. Order of work

| Step                        | What                                                           | Done when                                              |
| --------------------------- | -------------------------------------------------------------- | ------------------------------------------------------ |
| **1. Trial, no code**       | Post a cheap piece to a friend, and have it sent back          | We know the real cost, time and steps                  |
| **2. First release**        | Everything in "What we build" (§2)                             | An order goes from paid to delivered in the admin area |
| **3. Before higher values** | Insurance (§4), photos and the parcel rules (§5)               | We know in writing what is covered, then raise the limit |
| **4. As orders grow**       | Emails, returns, receiving stock, cost per parcel              | A return needs no notes on paper                       |
| **5. When it gets tedious** | Starshipit or similar, started by the `paid` event             | Labels and tracking need no typing                     |

## 10. Decisions to make

| # | Question                                             | Suggestion                                                       | Who |
| - | ---------------------------------------------------- | ---------------------------------------------------------------- | --- |
| 1 | Where is the stock kept in Australia, and who packs? | One place, locked away. The insurer may ask for more later      | Jam |
| 2 | What is the highest order value at launch?           | An amount we could afford to lose completely, until we are insured | Jam |
| 3 | What does the customer pay?                          | One flat price, or free with the cost built into prices          | Jam |
| 4 | Above what value do we not post at all?              | The policy's limit per parcel. Offer collection or a secure courier | Jam |
| 5 | How fast do we promise to ship?                      | Within 2 business days. Promise only what we can keep            | Jam |
| 6 | Who pays for returns?                                | Us if faulty. Change of mind: the customer, with our insured label | Jam |
| 7 | Does `stock` mean "in Australia" for now?            | Yes (§6, option A)                                               | Joe & Jam |

## Sources

Checked on 2026-12-31:

- Australia Post: [valuable items](https://auspost.com.au/personal/sending/sending-guidelines/sending-valuable-items), [Extra Cover prices](https://auspost.com.au/business/shipping/parcels-domestic/optional-extras), [prohibited and restricted items](https://auspost.com.au/content/dam/auspost_corp/media/documents/dangerous-and-prohibited-goods-guide.pdf), [business account comparison](https://auspost.com.au/business/grow-your-business/business-ideas-blog/mypost-business-vs-eparcel-contract), [API access](https://developers.auspost.com.au/apis/shipping-and-tracking/getting-started)
- Carriers and software: [CouriersPlease](https://www.couriersplease.com.au/cover-for-goods-in-transit), [Shippit](https://www.shippit.com/prohibited-items), [DHL Express](https://www.dhl.com/au-en/home/express/help-and-support/frequently-asked-questions/shipping-value-protection.html), [Starshipit prices](https://starshipit.com/au/pricing), [Starshipit webhooks](https://support.starshipit.com/articles/14700000001008-use-webhooks-and-tracking-updates)
- Insurance: [Marsh](https://www.au.marsh.com/business/retail/jewellers.html), [Centrestone](https://thejewellersblock.com.au/what-is-jewellers-block-insurance/), [Ardent](https://www.ardentinsure.com.au/jewellers-block.html)
- Importing: [Australian Border Force](https://www.abf.gov.au/importing-exporting-and-manufacturing/importing/how-to-import/types-of-imports/importing-precious-metals-coins-jewellery-currency), [trade agreement guide](https://www.dfat.gov.au/trade/agreements/in-force/chafta/doing-business-with-china/guide-to-using-chafta-to-export-or-import)

**Not confirmed:** whether Australia Post covers jewellery (its pages disagree, and some could only be read through search results), DHL's rules for jewellery sent within Australia, and whether Starshipit accepts jewellery. Ask each of them in writing.
