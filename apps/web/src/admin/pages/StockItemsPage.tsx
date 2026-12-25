import SearchOutlined from "@mui/icons-material/SearchOutlined";
import Chip from "@mui/material/Chip";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
} from "material-react-table";
import { stockItems, type StockItem } from "../data/stockItems";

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
  const table = useMaterialReactTable({
    columns,
    data: stockItems,
    getRowId: (item) => item.sku,
    enableFacetedValues: true, // fills the filter choices from the data
    enableStickyHeader: true,
    enableFullScreenToggle: false,
    initialState: {
      density: "compact",
      pagination: { pageIndex: 0, pageSize: 25 },
      showGlobalFilter: true,
    },
    // Material React Table 3 sets its search icon and clear button in a way MUI 9 ignores.
    muiSearchTextFieldProps: {
      type: "search", // the browser adds the clear button
      slotProps: {
        htmlInput: { "aria-label": "Search stock items" },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchOutlined fontSize="small" />
            </InputAdornment>
          ),
        },
      },
    },
    muiTablePaperProps: { elevation: 0, variant: "outlined" },
    muiTableContainerProps: { sx: { maxHeight: "calc(100vh - 290px)", minHeight: 300 } },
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
