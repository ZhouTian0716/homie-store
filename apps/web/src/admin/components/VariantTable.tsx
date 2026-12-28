import type { AdminProduct } from "@homie/shared/schemas/catalogue";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
} from "material-react-table";
import { useMemo } from "react";
import { formatMoney } from "../formatMoney";
import { searchFieldProps } from "../useAdminTable";

type Variant = AdminProduct["variants"][number];

const sourceLabels = { manual: "set by hand", base: "base price", converted: "converted" };

const numeric = {
  filterVariant: "range",
  sortUndefined: "last",
  muiTableHeadCellProps: { align: "right" },
  muiTableBodyCellProps: { align: "right" },
} satisfies Partial<MRT_ColumnDef<Variant>>;

function priceColumn(marketId: string): MRT_ColumnDef<Variant> {
  const priceIn = (variant: Variant) => variant.prices.find((item) => item.marketId === marketId);
  return {
    ...numeric,
    id: `price${marketId}`,
    header: `Price (${marketId})`,
    size: 130,
    accessorFn: (variant) => {
      const price = priceIn(variant)?.price;
      return price ? price.amount / 100 : undefined;
    },
    Cell: ({ row }) => {
      const found = priceIn(row.original);
      return (
        <Stack>
          {found?.price ? formatMoney(found.price) : "On request"}
          {found?.source && (
            <Typography variant="caption" color="text.secondary">
              {sourceLabels[found.source]}
            </Typography>
          )}
        </Stack>
      );
    },
  };
}

const createColumns = (markets: string[]): MRT_ColumnDef<Variant>[] => [
  { accessorKey: "sku", header: "SKU", size: 180 },
  { accessorKey: "options", header: "Options", size: 180 },
  ...markets.map(priceColumn),
  {
    id: "availability",
    header: "Availability",
    size: 140,
    accessorFn: ({ fulfilment }) => (fulfilment === "stock" ? "Ready stock" : "Made to order"),
    filterVariant: "select",
  },
  {
    ...numeric,
    id: "stock",
    header: "In stock",
    size: 110,
    accessorFn: ({ stock }) => stock ?? undefined,
    Cell: ({ row }) => row.original.stock ?? "–",
  },
  {
    ...numeric,
    id: "weight",
    header: "Weight",
    size: 110,
    accessorFn: ({ weightGrams }) => weightGrams ?? undefined,
    Cell: ({ row: { original } }) =>
      original.weightGrams === null ? "–" : `${original.weightGrams} g`,
  },
];

/** The variants of one product, shown when its row in the Products table is expanded. */
export function VariantTable({ product }: { product: AdminProduct }) {
  const { markets, variants, name } = product;
  const columns = useMemo(() => createColumns(markets), [markets]);
  const table = useMaterialReactTable({
    columns,
    data: variants,
    getRowId: ({ variantId }) => variantId,
    enableFacetedValues: true, // fills the filter choices from the data
    enableFullScreenToggle: false,
    initialState: {
      density: "compact",
      pagination: { pageIndex: 0, pageSize: 10 },
      showGlobalFilter: true,
    },
    muiPaginationProps: { rowsPerPageOptions: [10, 25, 50] },
    muiSearchTextFieldProps: searchFieldProps("variants"),
    muiTableProps: { "aria-label": `Variants of ${name}` },
    muiTablePaperProps: { elevation: 0, variant: "outlined" },
  });
  return <MaterialReactTable table={table} />;
}
