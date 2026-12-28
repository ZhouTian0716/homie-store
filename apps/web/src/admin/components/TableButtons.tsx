import AddOutlined from "@mui/icons-material/AddOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

interface TableButtonProps {
  label: string;
  onClick: () => void;
}

/** Above a table. */
export function CreateButton({ label, onClick }: TableButtonProps) {
  return (
    <Button
      size="small"
      variant="outlined"
      color="inherit"
      startIcon={<AddOutlined />}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}

/** In a table's Actions column. The label says which row, for screen readers. */
export function EditButton({ label, onClick }: TableButtonProps) {
  return (
    <Tooltip title="Edit">
      <IconButton size="small" aria-label={label} onClick={onClick}>
        <EditOutlined fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}
