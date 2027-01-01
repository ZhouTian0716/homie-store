import type { MarketId } from "@homie/shared/schemas/catalogue";
import type { AdminProduct, AdminVariant } from "@homie/shared/schemas/product";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
} from "material-react-table";
import { useMemo } from "react";
import { formatMoney } from "../formatMoney";
import { fulfilmentLabels } from "../labels";
import { searchFieldProps } from "../useAdminTable";
import { CreateButton, EditButton } from "./TableButtons";
import { thumbnailColumn } from "./thumbnailColumn";
import { VariantForm } from "./VariantForm";

const sourceLabels = { manual: "set by hand", base: "base price", converted: "converted" };

const numeric = {
  filterVariant: "range",
  sortUndefined: "last",
  muiTableHeadCellProps: { align: "right" },
  muiTableBodyCellProps: { align: "right" },
} satisfies Partial<MRT_ColumnDef<AdminVariant>>;

function priceColumn(marketId: MarketId): MRT_ColumnDef<AdminVariant> {
  const priceIn = (variant: AdminVariant) =>
    variant.prices.find((item) => item.marketId === marketId);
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

const createColumns = (markets: MarketId[]): MRT_ColumnDef<AdminVariant>[] => [
  thumbnailColumn(),
  { accessorKey: "sku", header: "SKU", size: 180 },
  { accessorKey: "options", header: "Options", size: 180 },
  ...markets.map(priceColumn),
  {
    id: "availability",
    header: "Availability",
    size: 140,
    accessorFn: ({ fulfilment }) => fulfilmentLabels[fulfilment],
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
    enableRowActions: true,
    renderRowActions: ({ row, table }) => (
      <EditButton label={`Edit ${row.original.sku}`} onClick={() => table.setEditingRow(row)} />
    ),
    muiEditRowDialogProps: { open: true, maxWidth: "sm", "aria-label": "Edit variant" },
    renderEditRowDialogContent: ({ row, table }) => (
      <VariantForm
        product={product}
        variant={row.original}
        onClose={() => table.setEditingRow(null)}
      />
    ),
    renderTopToolbarCustomActions: ({ table }) => (
      <CreateButton label="New variant" onClick={() => table.setCreatingRow(true)} />
    ),
    muiCreateRowModalProps: { open: true, maxWidth: "sm", "aria-label": "New variant" },
    renderCreateRowDialogContent: ({ table }) => (
      <VariantForm product={product} onClose={() => table.setCreatingRow(null)} />
    ),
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
