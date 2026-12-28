import RefreshOutlined from "@mui/icons-material/RefreshOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import type { TextFieldProps } from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  MRT_ShowHideColumnsButton,
  MRT_ToggleDensePaddingButton,
  MRT_ToggleFiltersButton,
  useMaterialReactTable,
  type MRT_ColumnDef,
  type MRT_RowData,
  type MRT_TableOptions,
} from "material-react-table";

interface AdminTableOptions<T extends MRT_RowData> {
  /** What the rows are, in lower case: "products". Used in labels and messages. */
  name: string;
  columns: MRT_ColumnDef<T>[];
  /** Result of the React Query call that loads the rows. */
  query: Pick<
    UseQueryResult<T[], unknown>,
    "data" | "isPending" | "isFetching" | "isError" | "refetch"
  >;
  getRowId: (row: T) => string;
  /** IDs of columns that start hidden. Admins can show them, and search still looks in them. */
  hiddenColumns?: string[];
  /** Content under a row when it is expanded. */
  renderDetailPanel?: MRT_TableOptions<T>["renderDetailPanel"];
}

const noRows: never[] = [];

/**
 * The search box of an admin table. Material React Table 3 sets its search icon and clear button
 * in a way MUI 9 ignores.
 */
export const searchFieldProps = (name: string): TextFieldProps => ({
  type: "search", // the browser adds the clear button
  slotProps: {
    htmlInput: { "aria-label": `Search ${name}` },
    input: {
      startAdornment: (
        <InputAdornment position="start">
          <SearchOutlined fontSize="small" />
        </InputAdornment>
      ),
    },
  },
});

/** The look and behaviour shared by all admin tables. */
export function useAdminTable<T extends MRT_RowData>({
  name,
  columns,
  query,
  getRowId,
  hiddenColumns = [],
  renderDetailPanel,
}: AdminTableOptions<T>) {
  return useMaterialReactTable<T>({
    columns,
    data: query.data ?? noRows,
    state: {
      isLoading: query.isPending,
      showProgressBars: query.isFetching,
      showAlertBanner: query.isError,
    },
    muiToolbarAlertBannerProps: query.isError
      ? { severity: "error", children: `Could not load the ${name}. Please try again.` }
      : undefined,
    getRowId,
    renderDetailPanel,
    enableFacetedValues: true, // fills the filter choices from the data
    enableStickyHeader: true,
    enableFullScreenToggle: false,
    enableColumnResizing: true,
    // Replaces the default buttons, so the standard ones are listed here too.
    renderToolbarInternalActions: ({ table }) => (
      <>
        <Tooltip title="Refresh">
          {/* The span keeps the tooltip working while the button is disabled. */}
          <span>
            <IconButton
              aria-label="Refresh"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              <RefreshOutlined />
            </IconButton>
          </span>
        </Tooltip>
        <MRT_ToggleFiltersButton table={table} />
        <MRT_ShowHideColumnsButton table={table} />
        <MRT_ToggleDensePaddingButton table={table} />
      </>
    ),
    initialState: {
      density: "compact",
      pagination: { pageIndex: 0, pageSize: 25 },
      showGlobalFilter: true,
      columnVisibility: Object.fromEntries(hiddenColumns.map((id) => [id, false])),
    },
    muiSearchTextFieldProps: searchFieldProps(name),
    muiTablePaperProps: { elevation: 0, variant: "outlined" },
    muiTableContainerProps: { sx: { maxHeight: "calc(100vh - 290px)", minHeight: 300 } },
  });
}
