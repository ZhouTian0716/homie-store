import { formatDate, formatDateTime } from "@homie/shared/dates";
import type { User } from "@homie/shared/schemas/user";
import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { MaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { trpc } from "../../lib/trpc";
import { userPictureUrl } from "../../lib/userPicture";
import { useAdminTable } from "../useAdminTable";

const fullName = ({ givenName, familyName }: User) => `${givenName} ${familyName}`.trim();

const columns: MRT_ColumnDef<User>[] = [
  {
    id: "name",
    accessorFn: fullName,
    header: "Name",
    size: 220,
    Cell: ({ row: { original: user }, renderedCellValue }) => (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        {/* Without a picture, or if it fails to load, this shows the first letter. */}
        <Avatar
          src={userPictureUrl(user.picture ?? undefined)}
          alt={fullName(user) || user.email}
          sx={{ width: 32, height: 32, fontSize: 14 }}
        >
          {(fullName(user) || user.email).charAt(0).toUpperCase()}
        </Avatar>
        <span>{fullName(user) ? renderedCellValue : "–"}</span>
      </Stack>
    ),
  },
  { accessorKey: "email", header: "Email", size: 240 },
  {
    accessorKey: "type",
    header: "User type",
    size: 150,
    filterVariant: "select",
    Cell: ({ row }) => (
      <Chip
        label={row.original.type}
        size="small"
        variant={row.original.type === "Admin" ? "filled" : "outlined"}
        color={row.original.type === "Admin" ? "secondary" : "default"}
      />
    ),
  },
  {
    accessorKey: "phone",
    header: "Phone",
    size: 150,
    Cell: ({ row }) => row.original.phone || "–",
  },
  { accessorKey: "status", header: "Status", size: 160, filterVariant: "select" },
  {
    id: "lastActiveAt",
    accessorFn: ({ lastActiveAt }) => lastActiveAt ?? undefined,
    header: "Last active",
    size: 190,
    sortUndefined: "last",
    enableColumnFilter: false,
    enableGlobalFilter: false,
    Cell: ({ row: { original: user } }) =>
      user.lastActiveAt ? formatDateTime(user.lastActiveAt) : "–",
  },
  {
    accessorKey: "createdAt",
    header: "Signed up",
    size: 150,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    Cell: ({ row }) => formatDate(row.original.createdAt),
  },
];

export function UsersPage() {
  const table = useAdminTable({
    name: "users",
    columns,
    query: useQuery(trpc.admin.users.list.queryOptions()),
    getRowId: (user) => user.id,
  });

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Users
      </Typography>
      <MaterialReactTable table={table} />
    </>
  );
}
