import { IconType } from "react-icons";
import {
  MdDashboard,
  MdPerson,
  MdShoppingCart,
  MdDescription,
  MdForum,
  MdAdsClick,
  MdNotifications,
  MdAnalytics,
  MdSettings,
} from "react-icons/md";

interface SidebarItem {
  name: string;
  path: string;
  icon: IconType;
}

const sidebarItems: SidebarItem[] = [
  {
    name: "Home",
    path: "/admin_shecures",
    icon: MdDashboard,
  },
  {
    name: "Shop",
    path: "/admin_shecures/users",
    icon: MdPerson,
  },
  {
    name: "Products",
    path: "/admin_shecures/products",
    icon: MdShoppingCart,
  },
  {
    name: "Win",
    path: "/admin_shecures/orders",
    icon: MdDescription,
  },
  {
    name: "Articles",
    path: "/admin_shecures/articles",
    icon: MdDescription,
  },
  {
    name: "Forum",
    path: "/admin_shecures/forum",
    icon: MdForum,
  },
  {
    name: "Advertisements",
    path: "/admin_shecures/advertisements",
    icon: MdAdsClick,
  },
  {
    name: "Notifications",
    path: "/admin_shecures/notifications",
    icon: MdNotifications,
  },
  {
    name: "Analytics",
    path: "/admin_shecures/analytics",
    icon: MdAnalytics,
  },
  {
    name: "Settings",
    path: "/admin_shecures/settings",
    icon: MdSettings,
  },
];

export default sidebarItems;
