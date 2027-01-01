# Halfway decisions: building our own store

> Joe's working guide. Follows the [Shopify comparison](shopify-comparison.md). Written 27 December 2026.
> Status: **Joe's choice is option C, our own store.** To be confirmed with Jam at the MVP review.

## 1. The decision

**We build the shop itself, and connect outside services for payments, invoices, shipping and accounting.**

- **We build** what makes this business different: catalogue, quote requests, custom designs, private suppliers, pricing per market, orders and the admin area.
- **We buy** what is the same for every shop, and risky to get wrong.

This is a sound choice for two reasons together: the business is unusual enough to benefit, and Joe wants the experience of the full business cycle. The second reason is valid, but Jam should know about it, because it affects how long things take.

### Do the reasons hold up?

| Reason                                          | Verdict                                                                                                                                                                                                              |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I gain full-cycle experience**                | **Strong.** Orders, payments and reconciliation are valuable skills, and you only learn them by running them.                                                                                                        |
| **The shop can always adapt to the business**   | **Strong for quotes, custom designs and sourcing.** Weak for standard features such as discounts or shipping labels, where platforms are already flexible.                                                           |
| **I can change things quickly**                 | **True while it is small.** It stays true only with tests, simple code and few half-finished features.                                                                                                               |
| **Full control, no provider limits**            | **Partly.** We still depend on AWS, Stripe and a shipping service. The difference is that we choose where, and can replace one part at a time.                                                                       |
| **No need to learn Shopify's or Medusa's docs** | **Partly.** Stripe, shipping and accounting services have docs and odd behaviour too. We swap one large thing to learn for several small ones.                                                                       |
| **Medusa would limit us**                       | **Weaker than it seems.** Its core is open source (MIT) and we would host and change it ourselves. Better reasons to skip it: it needs PostgreSQL while we chose DynamoDB, and we would have to learn its framework. |

**Use Medusa as a free checklist.** Before building carts, orders or refunds, look at how [its modules](https://github.com/medusajs/medusa) name and split things. It shows what an experienced commerce team thought necessary.

## 2. What to build and what to buy

| Area                                                          | Choice                                                           | Notes                                                                                                                                                   |
| ------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Catalogue, cart, quotes, custom designs, suppliers, admin** | Build                                                            | Our core                                                                                                                                                |
| **Orders and their history**                                  | Build                                                            | Our record of what was sold. Never rely on Stripe as the only copy.                                                                                     |
| **Card payments, Alipay, WeChat Pay**                         | Buy: Stripe Checkout                                             | Stripe hosts the page, so card numbers never reach us. Its WeChat Pay is for retail only, not wholesale.                                                |
| **Wholesale invoices**                                        | Buy: Stripe Invoicing (0.4% per paid invoice, plus payment fees) | Compare with sending invoices from the accounting software                                                                                              |
| **GST**                                                       | Build the simple part                                            | One rate, prices include GST. Stripe Tax (from A$0.75 per transaction by API) is worth it only when selling to places with complex tax, such as the US. |
| **Shipping labels and tracking**                              | Buy: e.g. Starshipit or Shippit                                  | Start by hand with Australia Post, and connect a service when it gets tedious                                                                           |
| **Accounting**                                                | Buy: Xero or MYOB                                                | Start with a monthly export, and connect it later                                                                                                       |
| **Emails**                                                    | Buy delivery (AWS SES), build the templates                      |                                                                                                                                                         |
| **Fraud checks**                                              | Buy: Stripe Radar                                                | Jewellery is a target: small, valuable, easy to resell                                                                                                  |

### Keep every outside service replaceable

In January 2026 the Australian courier [Sendle stopped taking bookings](https://www.thenewdaily.com.au/finance/consumer/2026/01/12/sendle-shut-down-australia) and shops had to switch at once. So:

1. Put each service behind our own small interface, as already planned with `PaymentProvider`. Do the same for shipping, invoices and accounting.
2. Save our own copy of what matters: amounts, references, tracking numbers.
3. Always have a manual way to do it. An admin should be able to type in a tracking number or mark a bank transfer as paid.

## 3. What someone without a sales background can miss

This is the main part. Mature platforms handle these quietly.

### Money

- [ ] **An order is a frozen copy.** Save the product name, price, GST, currency, exchange rate and address as they were. Later edits must not change old orders.
- [ ] **Payment messages can arrive twice, late or in the wrong order.** Stripe [says so itself](https://docs.stripe.com/webhooks). Save each event ID and ignore repeats.
- [ ] **The "thank you" page is not proof of payment.** Only Stripe's message to our server is. Customers close tabs.
- [ ] **Refunds are often partial.** One item of three, or shipping only. Track the refunded amount per item, and never allow more than was paid.
- [ ] **Chargebacks:** the bank takes the money back weeks later. Keep proof of delivery and all messages.
- [ ] **What Stripe pays out is not what we sold.** Fees and refunds are taken off first. Match payouts to orders every month.
- [ ] **Deposits** on custom designs: decide when they stop being refundable, and write it down before taking one.
- [ ] **Profit per order** = price − factory cost − shipping − packaging − payment fee − GST − returns. Show it in the admin area early. It tells you whether the business works.

### Stock

- [ ] **Two people buy the last ring.** Reduce stock in the same database transaction that creates the order, only if enough is left. DynamoDB [supports this](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html).
- [ ] **Exact stock counts are public** on the product page, so competitors see them too, and they can be a minute old. Decided: show "Only a few left" at 3 or fewer instead of the number, and check stock again in the cart and at checkout. To be built with the [cart](../Tech/Notes/cart-design.md).
- [ ] **Stock held by an unpaid checkout** must be released after a time limit.
- [ ] **Keep a history of stock changes** (sold, returned, damaged, corrected), not just the current number.
- [ ] **Returned does not mean sellable.** Someone must check the item first.

### After the sale

- [ ] **One order can be several parcels:** a ready-made item now, a made-to-order ring in 25 days.
- [ ] **Customers change their minds:** wrong address, wrong ring size, cancel before shipping. Decide up to which step each is allowed.
- [ ] **Late factory:** who tells the customer, and when can they cancel?
- [ ] **Valuable parcels** need tracking, a signature and insurance.
- [ ] **Staff need notes and a history** on each order: who did what, and when.

### Law and trust (Australia; confirm with an accountant or lawyer)

- [ ] **A "no refunds" policy is not allowed** for faulty goods. Refusing a change of mind is allowed. See the [ACCC](https://www.accc.gov.au/business/problem-with-a-product-or-service-you-sold/repair-replace-refund-cancel).
- [ ] **Tax invoices, GST registration and how long to keep records:** ask the accountant for the exact rules before the first sale.
- [ ] **Describe materials exactly:** plated is not gold, and lab-grown is not natural.
- [ ] **Show the full price early.** Surprise shipping costs at the last step lose sales.
- [ ] **Trust signals:** a real address, ring size guide, delivery times, returns page and real photos matter more for jewellery than extra features.

### Selling

- [ ] **Nobody comes because the site exists.** Decide with Jam how the first 100 visitors arrive.
- [ ] **Measure the steps:** visited → viewed a product → added to cart or asked for a quote → paid. Without this, you guess what to fix.
- [ ] **Reply speed wins quotes.** Record when a request came in and when it was answered.
- [ ] **Know why quotes are lost:** price, minimum order, time or no answer.

## 4. Rules to follow while building

1. **Do it by hand first, automate later.** Handle the first 10–20 orders with simple admin buttons. Then automate what hurt.
2. **Money code gets the most tests.** Test double messages, partial refunds, the last item in stock and expired payments before going live.
3. **Never delete or overwrite money records.** Add a correcting entry instead.
4. **Write the order steps down before coding them:** e.g. awaiting payment → paid → in production → shipped → delivered, plus cancelled and refunded. Say who can move an order, and what happens.
5. **Before each feature, ask:** what does Shopify do here, and why? Read its help page for ten minutes. You don't have to copy it.
6. **Every feature needs a reason from Jam or a customer.** "It would be interesting to build" is fine for learning, but it goes after what the business needs.
7. **Separate AWS accounts and tested backups** before real customers. The plan already asks for separate accounts.
8. **Write down how to run it.** Someone else should be able to deploy, refund and restore from the notes.

## 5. Order of work

> **Changed on 1 January 2027:** there is no fixed release date now, and Joe sets the pace. Retail comes first: cart, then checkout (step 3). Quotes wait until they are discussed with Jam, and so does step 2, which depends on them.

| Step                               | Goal                                                                       | Done when                                           |
| ---------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------- |
| **1. Finish the MVP**              | Catalogue, cart, quotes, custom designs                                    | The team reviews it (about 5–12 January 2027)       |
| **2. Sell one real thing by hand** | Quote → invoice → bank transfer → factory → delivery, with little new code | One real customer has paid and received their order |
| **3. Simple checkout**             | Australia only, card only, ready stock only, one shipping price            | 10 paid orders, with a refund tested                |
| **4. Reduce manual work**          | Emails, shipping labels, accounting export                                 | An order takes a few minutes of admin time          |
| **5. Expand**                      | Deposits, Alipay and WeChat Pay, more markets                              | Decided from real sales figures                     |

Step 2 needs a registered business first, but it teaches the full cycle fastest, and quotes are where our own build is strongest.

## 6. When to think again

Choosing C now is not permanent. Look at options A and B again if:

- checkout is not live **three months** after starting it,
- most income is plain retail, and quotes or custom designs are rare,
- running the shop takes more of Joe's time than improving it, for two months in a row, or
- Joe can no longer give the project regular time.

Keeping products, orders and customers in clean, exportable data makes a later move possible.

## 7. To agree with Jam

- [ ] That we build our own, and that Joe's learning is one of the reasons
- [ ] How many hours a week Joe can give, and what happens when Joe is away
- [ ] Who decides what gets built next
- [ ] Who owns the code and the AWS account if someone leaves
- [ ] Who answers customers, packs orders and approves refunds
- [ ] The "think again" points in section 6

## What was checked

Stripe prices, webhook behaviour, DynamoDB transactions and Medusa's database were checked on official pages, and the refund rules through a search of the ACCC site. The Australian Tax Office pages could not be opened, so no tax figures are given. Starshipit, Shippit, Xero and MYOB are common choices, not yet compared. The time limits in section 6 are suggestions. The rest is general commerce knowledge.
