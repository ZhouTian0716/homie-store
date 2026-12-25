import type { StockItem } from "@homie/shared/schemas/stock-item";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { MaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { trpc } from "../../lib/trpc";
import { useAdminTable } from "../useAdminTable";

const aud = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
  maximumFractionDigits: 0,
});

const columns: MRT_ColumnDef<StockItem>[] = [
  { accessorKey: "sku", header: "SKU", size: 100 },
  { accessorKey: "name", header: "Name", size: 210 },
  { accessorKey: "category", header: "Category", size: 120, filterVariant: "multi-select" },
  { accessorKey: "material", header: "Material", size: 170, filterVariant: "multi-select" },
  { accessorKey: "availability", header: "Availability", size: 130, filterVariant: "select" },
  {
    accessorKey: "quantity",
    header: "Quantity",
    size: 110,
    filterVariant: "range",
    muiTableHeadCellProps: { align: "right" },
    muiTableBodyCellProps: { align: "right" },
    Cell: ({ row }) => row.original.quantity ?? "–",
  },
  {
    accessorKey: "priceAud",
    header: "Price (AUD)",
    size: 120,
    filterVariant: "range",
    muiTableHeadCellProps: { align: "right" },
    muiTableBodyCellProps: { align: "right" },
    Cell: ({ row }) => aud.format(row.original.priceAud),
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 100,
    filterVariant: "select",
    Cell: ({ row }) => (
      <Chip
        label={row.original.status}
        size="small"
        variant="outlined"
        color={row.original.status === "Published" ? "success" : "default"}
      />
    ),
  },
];

export function StockItemsPage() {
  const table = useAdminTable({
    name: "stock items",
    columns,
    query: useQuery(trpc.admin.stockItems.list.queryOptions()),
    getRowId: (item) => item.sku,
  });

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Stock items
      </Typography>
      <MaterialReactTable table={table} />
    </>
  );
}
