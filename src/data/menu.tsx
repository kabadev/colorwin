import { Clock1 } from "lucide-react";
import { IconType } from "react-icons";
import { FaClock, FaMoneyBill, FaUser } from "react-icons/fa";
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
  MdHome,
} from "react-icons/md";

interface SidebarItem {
  name: string;
  path: string;
  icon: IconType;
}

const sidebarItems: SidebarItem[] = [
  {
    name: "Home",
    path: "/",
    icon: MdHome,
  },
  {
    name: "Recharge / Deposit",
    path: "/recharge",
    icon: FaMoneyBill,
  },
  {
    name: "Withdraw Funds",
    path: "/withdraw",
    icon: FaMoneyBill,
  },
  {
    name: "Transaction History",
    path: "/transactions",
    icon: FaClock,
  },
];

export default sidebarItems;
