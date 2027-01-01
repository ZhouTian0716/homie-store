import type { PolicyId } from "@homie/shared/schemas/policy";
import { richTextSchema, type RichTextNode } from "@homie/shared/schemas/rich-text";
import type { PolicyDraft, PolicyVersion } from "../src/db/entities.js";

// Sample texts for building the site. NOT legal advice: a lawyer must replace them before launch.

const seededAt = "2027-01-01T00:00:00.000Z";

const text = (value: string, bold = false): RichTextNode => ({
  type: "text",
  text: value,
  ...(bold && { marks: [{ type: "bold" }] }),
});
const p = (value: string): RichTextNode => ({ type: "paragraph", content: [text(value)] });
const h2 = (value: string): RichTextNode => ({
  type: "heading",
  attrs: { level: 2 },
  content: [text(value)],
});
const quote = (value: string): RichTextNode => ({ type: "blockquote", content: [p(value)] });
const list =
  (type: "bulletList" | "orderedList") =>
  (...items: string[]): RichTextNode => ({
    type,
    content: items.map((item) => ({ type: "listItem", content: [p(item)] })),
  });
const bullets = list("bulletList");
const numbers = list("orderedList");

/** The first row is the header. */
const table = (...rows: string[][]): RichTextNode => ({
  type: "table",
  content: rows.map((cells, row) => ({
    type: "tableRow",
    content: cells.map((cell) => ({
      type: row === 0 ? "tableHeader" : "tableCell",
      content: [p(cell)],
    })),
  })),
});

const linkTo = (before: string, label: string, href: string): RichTextNode => ({
  type: "paragraph",
  content: [
    text(before),
    { type: "text", text: label, marks: [{ type: "link", attrs: { href } }] },
  ],
});

interface Sample extends PolicyId {
  title: string;
  content: RichTextNode[];
}

const samples: Sample[] = [
  {
    type: "privacy",
    locale: "en-AU",
    title: "Privacy Policy",
    content: [
      quote("Sample text for the preview site. It is not our final policy."),
      p(
        "This policy explains what personal information Homie Jewellery collects, why we collect it, and the choices you have. We follow the Australian Privacy Principles in the Privacy Act 1988."
      ),
      h2("What we collect"),
      table(
        ["Information", "Examples", "Why we need it"],
        ["Contact details", "Name, email, phone number", "To run your account and answer you"],
        ["Order details", "Items, delivery address", "To make, deliver and support your order"],
        ["Payment status", "Paid or refunded", "To confirm your order. We never see card numbers"],
        ["Site usage", "Pages viewed, language chosen", "To keep the site working and improve it"]
      ),
      h2("How we use it"),
      bullets(
        "To process orders, returns and repairs.",
        "To reply to questions and custom design requests.",
        "To send news about new pieces, only if you sign up for it.",
        "To prevent fraud and meet our legal duties."
      ),
      h2("Who we share it with"),
      p("We do not sell your information. We share only what is needed with:"),
      bullets(
        "payment providers, who handle your card details directly",
        "delivery companies, who need your name, address and phone number",
        "the workshop making your piece, when it is a custom order",
        "hosting providers, who store our data, including in Sydney, Australia"
      ),
      h2("How long we keep it"),
      p(
        "We keep order records for seven years, as tax law requires. We delete your account details when you close your account, unless the law requires us to keep them."
      ),
      h2("Your choices"),
      numbers(
        "Ask for a copy of the information we hold about you.",
        "Ask us to correct or delete it.",
        "Unsubscribe from marketing at any time, using the link in each email.",
        "Complain to us first, and we will reply within 30 days."
      ),
      linkTo(
        "If our reply does not resolve your complaint, you can contact the ",
        "Office of the Australian Information Commissioner",
        "https://www.oaic.gov.au"
      ),
    ],
  },
  {
    type: "privacy",
    locale: "zh-CN",
    title: "隐私政策",
    content: [
      quote("此为预览网站的示例文本，并非正式政策。"),
      p(
        "本政策说明 Homie 珠宝收集哪些个人信息、收集的原因，以及您享有的选择。我们依照《中华人民共和国个人信息保护法》处理您的个人信息。"
      ),
      h2("我们收集的信息"),
      table(
        ["信息类别", "示例", "用途"],
        ["联系方式", "姓名、邮箱、手机号码", "管理您的账户并回复您的咨询"],
        ["订单信息", "商品、收货地址", "制作、配送商品并提供售后服务"],
        ["支付状态", "已支付或已退款", "确认订单。我们不会接触您的支付账户信息"],
        ["网站使用情况", "浏览的页面、选择的语言", "维持网站运行并加以改进"]
      ),
      h2("我们如何使用信息"),
      bullets(
        "处理订单、退换货和维修。",
        "回复咨询和定制设计需求。",
        "仅在您订阅后，向您发送新品资讯。",
        "防范欺诈并履行法律义务。"
      ),
      h2("跨境传输"),
      p(
        "我们的服务器位于澳大利亚悉尼，因此您的信息会传输至中国境外。我们会在传输前征得您的单独同意。"
      ),
      h2("您的权利"),
      numbers(
        "查阅、复制我们持有的您的个人信息。",
        "要求我们更正或删除您的个人信息。",
        "随时撤回同意或取消订阅。",
        "向我们投诉，我们会在 15 个工作日内答复。"
      ),
      p("未满 14 周岁的用户，请由监护人陪同使用本网站。"),
    ],
  },
  {
    type: "terms",
    locale: "en-AU",
    title: "Terms of Sale",
    content: [
      quote("Sample text for the preview site. These are not our final terms."),
      p(
        "These terms apply when you buy from Homie Jewellery in Australia. By placing an order, you agree to them."
      ),
      h2("Prices and payment"),
      bullets(
        "Prices are in Australian dollars and include GST.",
        "We take payment in full when you order, unless we agree on a deposit in writing.",
        "If a price is clearly wrong, we will contact you before we accept the order."
      ),
      h2("Making and delivery"),
      table(
        ["Type of piece", "Ready to send", "Can be cancelled"],
        ["Ready stock", "Within 2 business days", "Until it is sent"],
        ["Made to order", "See the lead time on the product page", "Within 24 hours"],
        ["Custom design", "As agreed in your quote", "Until you approve the design"]
      ),
      p("Every delivery is insured and needs a signature."),
      h2("Returns"),
      p(
        "You can return ready stock within 30 days if it is unworn and in its original packaging. Made to order, engraved and custom pieces can be returned only if something is wrong with them."
      ),
      h2("Your rights under Australian Consumer Law"),
      p(
        "Our goods come with guarantees that cannot be excluded under the Australian Consumer Law. You are entitled to a replacement or refund for a major failure and compensation for any other reasonably foreseeable loss or damage. You are also entitled to have the goods repaired or replaced if they fail to be of acceptable quality and the failure does not amount to a major failure."
      ),
      h2("How to make a claim"),
      numbers(
        "Contact us with your order number and a photo of the problem.",
        "Send us the piece. We pay for postage if it is faulty.",
        "We inspect it within 10 business days and agree a repair, replacement or refund with you."
      ),
      linkTo("Read more about your rights at the ", "ACCC", "https://www.accc.gov.au"),
    ],
  },
  {
    type: "terms",
    locale: "zh-CN",
    title: "销售条款",
    content: [
      quote("此为预览网站的示例文本，并非正式条款。"),
      p("您在中国大陆通过本网站购买 Homie 珠宝的商品时，适用本条款。提交订单即表示您同意本条款。"),
      h2("价格与支付"),
      bullets(
        "价格以人民币标示，已含税费。",
        "除书面约定支付定金外，下单时须支付全款。",
        "如价格存在明显错误，我们会在接受订单前与您联系。"
      ),
      h2("制作与配送"),
      table(
        ["商品类型", "发货时间", "可否取消"],
        ["现货", "2 个工作日内", "发货前可取消"],
        ["按单制作", "以商品页面标示为准", "下单后 24 小时内可取消"],
        ["定制设计", "以报价单约定为准", "确认设计前可取消"]
      ),
      p("所有包裹均已投保，签收时请当面查验。"),
      h2("退换货"),
      p(
        "现货商品自签收之日起七日内可无理由退货，商品须完好、未佩戴并保留原包装。按单制作、刻字及定制商品不适用七日无理由退货，质量问题除外。"
      ),
      h2("售后流程"),
      numbers(
        "联系我们，并提供订单号和问题照片。",
        "寄回商品。如属质量问题，运费由我们承担。",
        "我们会在 10 个工作日内完成检验，并与您确认维修、更换或退款。"
      ),
      p("因本条款产生的争议，双方应先协商解决。"),
    ],
  },
];

/** Each sample is both the draft and the published version. */
export const policies: (PolicyDraft | PolicyVersion)[] = samples.flatMap(
  ({ type, locale, title, content }) => {
    const record = {
      storeId: "jewellery",
      type,
      locale,
      title,
      content: JSON.stringify(richTextSchema.parse({ type: "doc", content })),
      publishedAt: seededAt,
      createdAt: seededAt,
      updatedAt: seededAt,
      demo: true,
    };
    return [
      { entityType: "PolicyDraft", ...record },
      { entityType: "PolicyVersion", ...record },
    ];
  }
);
