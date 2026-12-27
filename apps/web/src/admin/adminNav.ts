import DiamondOutlined from "@mui/icons-material/DiamondOutlined";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";

export const adminRoot = "/admin-portal";

/** Sidebar links, in order. A new page also needs a route in AdminPortal.tsx. */
export const adminNav = [
  { label: "Home", path: adminRoot, Icon: HomeOutlined },
  { label: "Products", path: `${adminRoot}/products`, Icon: DiamondOutlined },
  { label: "Stock items", path: `${adminRoot}/stock-items`, Icon: Inventory2Outlined },
  { label: "Users", path: `${adminRoot}/users`, Icon: PeopleOutlined },
];
