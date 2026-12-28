import DiamondOutlined from "@mui/icons-material/DiamondOutlined";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";

export const adminRoot = "/admin-portal";

/** Sidebar links, in order. A new page also needs a route in AdminPortal.tsx. */
export const adminNav = [
  { label: "Home", path: adminRoot, Icon: HomeOutlined },
  { label: "Products", path: `${adminRoot}/products`, Icon: DiamondOutlined },
  { label: "Users", path: `${adminRoot}/users`, Icon: PeopleOutlined },
];
