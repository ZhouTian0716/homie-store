import type { MarketId } from "@homie/shared/schemas/catalogue";
import type { AdminProduct } from "@homie/shared/schemas/product";
import { formatDate, formatDateTime } from "@homie/shared/dates";
import BrokenImageOutlined from "@mui/icons-material/BrokenImageOutlined";
import { Avatar, Chip, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { MaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { mediaUrl } from "../../lib/productMedia";
import { CreateProductForm } from "../components/CreateProductForm";
import { EditLink } from "../components/TableButtons";
import { VariantTable } from "../components/VariantTable";
import { productsPath } from "../adminNav";
import { formatMoney } from "../formatMoney";
import { statusLabels } from "../labels";
import { adminProductsQuery } from "../adminProducts";
import { useAdminTable } from "../useAdminTable";

/** Prices of all variants in one market, cheapest first. */
const pricesIn = (product: AdminProduct, marketId: MarketId) =>
  product.variants
    ?.flatMap(({ prices }) => prices.find((item) => item.marketId === marketId)?.price ?? [])
    .sort((a, b) => a.amount - b.amount);

/** When the product or any of its variants was last saved. ISO dates sort in order of time. */
const lastUpdated = ({ updatedAt, variants }: AdminProduct) =>
  [updatedAt, ...(variants?.map((variant) => variant.updatedAt) ?? [])].sort().at(-1);

function priceColumn(marketId: MarketId, header: string): MRT_ColumnDef<AdminProduct> {
  return {
    id: `price${marketId}`,
    header,
    size: 170,
    // Sorts and filters by the cheapest variant.
    accessorFn: (product) => (pricesIn(product, marketId)?.[0]?.amount ?? 0) / 100,
    filterVariant: "range",
    muiTableHeadCellProps: { align: "right" },
    muiTableBodyCellProps: { align: "right" },
    Cell: ({ row: { original } }) => {
      if (!original.markets.includes(marketId)) return "Not sold";
      const prices = pricesIn(original, marketId);
      const [min, max] = [prices[0], prices.at(-1)];
      if (!min || !max) return "On request";
      return min.amount === max.amount
        ? formatMoney(min)
        : `${formatMoney(min)} – ${formatMoney(max)}`;
    },
  };
}

// While loading, the table draws placeholder rows whose fields are all empty, whatever the types
// say. That is why every accessorFn here uses `?.`.
const columns: MRT_ColumnDef<AdminProduct>[] = [
  {
    id: "thumbnail",
    header: "Thumbnail",
    size: 80,
    columnDefType: "display", // no sorting, filtering or search
    // Blank without a cover, or if the cover is a video.
    Cell: ({ row: { original } }) => {
      const cover = original.media?.find(({ isCover }) => isCover);
      if (cover?.type !== "image") return null;
      return (
        // The name is in the next column, so screen readers can skip the picture.
        <Avatar variant="rounded" src={mediaUrl(cover.path)} alt="" sx={{ width: 32, height: 32 }}>
          {/* Shown if the picture fails to load. */}
          <BrokenImageOutlined fontSize="small" />
        </Avatar>
      );
    },
  },
  { accessorKey: "name", header: "Name", size: 270 },
  { accessorKey: "category", header: "Category", size: 120, filterVariant: "multi-select" },
  {
    id: "metals",
    header: "Metal",
    size: 190,
    accessorFn: ({ metals }) => metals?.join(", "),
    Cell: ({ row: { original } }) => (
      <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: "wrap" }}>
        {original.metals.map((metal) => (
          <Chip key={metal} label={metal} size="small" variant="outlined" />
        ))}
      </Stack>
    ),
  },
  {
    id: "variantCount",
    accessorFn: ({ variants }) => variants?.length,
    header: "Variants",
    size: 100,
    filterVariant: "range",
    muiTableHeadCellProps: { align: "right" },
    muiTableBodyCellProps: { align: "right" },
  },
  priceColumn("AU", "Price (AU)"),
  priceColumn("CN", "Price (CN)"),
  {
    id: "status",
    header: "Status",
    size: 110,
    accessorFn: ({ status }) => statusLabels[status],
    filterVariant: "select",
    Cell: ({ row: { original } }) => (
      <Chip
        label={statusLabels[original.status]}
        size="small"
        variant="outlined"
        color={original.status === "published" ? "success" : "default"}
      />
    ),
  },
  { accessorKey: "nameZh", header: "Chinese name", size: 200 },
  {
    accessorKey: "collection",
    header: "Collection",
    size: 120,
    filterVariant: "select",
    Cell: ({ row }) => row.original.collection ?? "–",
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    size: 120,
    enableColumnFilter: false,
    Cell: ({ row }) => formatDate(row.original.createdAt),
  },
  {
    id: "updatedAt",
    accessorFn: lastUpdated,
    header: "Updated",
    size: 190,
    sortingFn: "basic",
    enableColumnFilter: false,
    enableGlobalFilter: false,
    Cell: ({ row }) => formatDateTime(lastUpdated(row.original)),
  },
  // Hidden, but lets the search box find a product by any of its SKUs.
  {
    id: "skus",
    header: "SKUs",
    size: 250,
    accessorFn: ({ variants }) => variants?.map(({ sku }) => sku).join(" "),
  },
];

export function ProductsPage() {
  const table = useAdminTable({
    name: "products",
    columns,
    query: useQuery(adminProductsQuery),
    getRowId: ({ productId }) => productId,
    hiddenColumns: ["skus", "nameZh", "collection"],
    initialSorting: [{ id: "updatedAt", desc: true }],
    renderDetailPanel: ({ row }) => <VariantTable product={row.original} />,
    renderRowActions: ({ row: { original } }) => (
      <EditLink label={`Edit ${original.name}`} to={`${productsPath}/${original.productId}/edit`} />
    ),
    createLabel: "New product",
    muiCreateRowModalProps: { maxWidth: "sm", "aria-label": "New product" },
    renderCreateRowDialogContent: ({ table }) => (
      <CreateProductForm onClose={() => table.setCreatingRow(null)} />
    ),
  });

  // console.log("product data:", JSON.stringify(table.options.data[0], null, 2));

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        Products
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Expand a product to see its variants. Each variant is one version you can buy, with its own
        SKU, price and stock.
      </Typography>
      <MaterialReactTable table={table} />
    </>
  );
}
