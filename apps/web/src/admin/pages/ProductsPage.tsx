import type { AdminProduct, Money } from "@homie/shared/schemas/catalogue";
import { formatDate } from "@homie/shared/dates";
import {
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { MaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { trpc } from "../../lib/trpc";
import { useAdminTable } from "../useAdminTable";

const formats = {
  AUD: new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }),
  CNY: new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0,
  }),
};
const formatMoney = ({ amount, currency }: Money) => formats[currency].format(amount / 100);

const statusLabels = { draft: "Draft", published: "Published", archived: "Archived" };
const sourceLabels = { manual: "set by hand", base: "base price", converted: "converted" };

/** Prices of all variants in one market, cheapest first. */
const pricesIn = (product: AdminProduct, marketId: string) =>
  product.variants
    ?.flatMap(({ prices }) => prices.find((item) => item.marketId === marketId)?.price ?? [])
    .sort((a, b) => a.amount - b.amount);

function priceColumn(marketId: string, header: string): MRT_ColumnDef<AdminProduct> {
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
  { accessorKey: "name", header: "Name", size: 270 },
  { accessorKey: "category", header: "Category", size: 120, filterVariant: "multi-select" },
  {
    id: "metals",
    header: "Metal",
    size: 190,
    accessorFn: ({ metals }) => metals?.join(", "),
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
    query: useQuery(trpc.admin.products.list.queryOptions()),
    getRowId: ({ productId }) => productId,
    hiddenColumns: ["skus", "nameZh", "collection", "createdAt"],
    renderDetailPanel: ({ row }) => <VariantTable product={row.original} />,
  });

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

function VariantTable({ product }: { product: AdminProduct }) {
  return (
    <Table size="small" aria-label={`Variants of ${product.name}`}>
      <TableHead>
        <TableRow>
          <TableCell>SKU</TableCell>
          <TableCell>Options</TableCell>
          {product.markets.map((marketId) => (
            <TableCell key={marketId} align="right">
              Price ({marketId})
            </TableCell>
          ))}
          <TableCell>Availability</TableCell>
          <TableCell align="right">In stock</TableCell>
          <TableCell align="right">Weight</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {product.variants.map((variant) => (
          <TableRow key={variant.variantId}>
            <TableCell>{variant.sku}</TableCell>
            <TableCell>{variant.options}</TableCell>
            {product.markets.map((marketId) => {
              const found = variant.prices.find((item) => item.marketId === marketId);
              return (
                <TableCell key={marketId} align="right">
                  <Stack>
                    {found?.price ? formatMoney(found.price) : "On request"}
                    {found?.source && (
                      <Typography variant="caption" color="text.secondary">
                        {sourceLabels[found.source]}
                      </Typography>
                    )}
                  </Stack>
                </TableCell>
              );
            })}
            <TableCell>
              {variant.fulfilment === "stock" ? "Ready stock" : "Made to order"}
            </TableCell>
            <TableCell align="right">{variant.stock ?? "–"}</TableCell>
            <TableCell align="right">
              {variant.weightGrams === null ? "–" : `${variant.weightGrams} g`}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
