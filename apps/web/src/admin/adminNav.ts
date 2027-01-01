import {
  ArticleOutlined,
  BarChartOutlined,
  CampaignOutlined,
  DiamondOutlined,
  HomeOutlined,
  LocalOfferOutlined,
  PeopleOutlined,
  SettingsOutlined,
  type SvgIconComponent,
} from "@mui/icons-material";

export const adminRoot = "/admin-portal";
export const productsPath = `${adminRoot}/products`;

type AdminNavPage = {
  label: string;
  path: string;
  enabled: boolean;
};

export type AdminNavLink = AdminNavPage & { Icon: SvgIconComponent };

/** Has no page of its own, so no path: clicking it only shows or hides its sub pages. */
export type AdminNavGroup = {
  label: string;
  Icon: SvgIconComponent;
  enabled: boolean;
  children: AdminNavPage[];
};

type AdminNavItem = AdminNavLink | AdminNavGroup;

/** Sidebar items, in order. A new page also needs a route in AdminPortal.tsx. */
export const adminNav: AdminNavItem[] = [
  { label: "Home", path: adminRoot, Icon: HomeOutlined, enabled: true },
  { label: "Products", path: productsPath, Icon: DiamondOutlined, enabled: true },
  { label: "Users", path: `${adminRoot}/users`, Icon: PeopleOutlined, enabled: true },
  { label: "Customers", path: `${adminRoot}/customers`, Icon: PeopleOutlined, enabled: false },
  { label: "Content", path: `${adminRoot}/content`, Icon: ArticleOutlined, enabled: false },
  { label: "Analytics", path: `${adminRoot}/analytics`, Icon: BarChartOutlined, enabled: false },
  { label: "Marketing", path: `${adminRoot}/marketing`, Icon: CampaignOutlined, enabled: false },
  {
    label: "Promotions",
    path: `${adminRoot}/promotions`,
    Icon: LocalOfferOutlined,
    enabled: false,
  },
  {
    label: "Settings",
    Icon: SettingsOutlined,
    enabled: true,
    children: [
      { label: "Store configs", path: `${adminRoot}/settings/store-configs`, enabled: true },
      { label: "Policies", path: `${adminRoot}/settings/policies`, enabled: true },
    ],
  },
];

/** Every page in the sidebar, with sub pages using their group's icon. */
export const adminNavPages: AdminNavLink[] = adminNav.flatMap((item) =>
  "children" in item ? item.children.map((page) => ({ ...page, Icon: item.Icon })) : item
);

/** Whether the page at `path`, or one below it, is showing. Home matches only itself. */
export function isCurrentPath(path: string, pathname: string) {
  return pathname === path || (path !== adminRoot && pathname.startsWith(`${path}/`));
}
