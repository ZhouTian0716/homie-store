export interface StockItem {
  sku: string;
  name: string;
  category: string;
  material: string;
  availability: "Ready stock" | "Made to order";
  /** Null for made to order: only ready stock is counted (Business Plan §2.3). */
  quantity: number | null;
  priceAud: number;
  status: "Published" | "Draft";
}

const categories = [
  { name: "Ring", plural: "Rings", code: "RNG" },
  { name: "Necklace", plural: "Necklaces", code: "NCK" },
  { name: "Earrings", plural: "Earrings", code: "EAR" },
  { name: "Bracelet", plural: "Bracelets", code: "BRC" },
  { name: "Pendant", plural: "Pendants", code: "PND" },
];
const materials = [
  { name: "18K gold", minPrice: 900, maxPrice: 6000 },
  { name: "Platinum", minPrice: 1200, maxPrice: 8000 },
  { name: "925 sterling silver", minPrice: 40, maxPrice: 220 },
  { name: "18K gold-plated brass", minPrice: 20, maxPrice: 90 },
];
const stones = ["Diamond", "Sapphire", "Ruby", "Emerald", "Pearl", "Cubic Zirconia"];
const styles = ["Solitaire", "Halo", "Classic", "Twist", "Vintage", "Pavé", "Bezel"];

/** Random numbers from a fixed seed (mulberry32), so every reload shows the same items. */
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function createStockItems(count: number): StockItem[] {
  const random = createRandom(1);
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const pick = <T>(list: readonly T[]) => list[between(0, list.length - 1)] as T;

  return Array.from({ length: count }, (_, index) => {
    const category = pick(categories);
    const material = pick(materials);
    const readyStock = random() < 0.7;
    return {
      sku: `${category.code}-${String(index + 1).padStart(4, "0")}`,
      name: `${pick(styles)} ${pick(stones)} ${category.name}`,
      category: category.plural,
      material: material.name,
      availability: readyStock ? "Ready stock" : "Made to order",
      quantity: readyStock ? between(0, 120) : null,
      priceAud: between(material.minPrice, material.maxPrice),
      status: random() < 0.85 ? "Published" : "Draft",
    };
  });
}

/** Dummy data until products come from the API. */
export const stockItems = createStockItems(300);
