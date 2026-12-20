import { IconType } from "react-icons";
import { FaClock, FaMoneyBill } from "react-icons/fa";
import { MdHome } from "react-icons/md";

interface SidebarItem {
  name: string;
  shortName: string;
  path: string;
  icon: IconType;
}

const sidebarItems: SidebarItem[] = [
  {
    name: "Home",
    shortName: "Home",
    path: "/",
    icon: MdHome,
  },
  {
    name: "Recharge / Deposit",
    shortName: "Recharge",
    path: "/recharge",
    icon: FaMoneyBill,
  },
  {
    name: "Withdraw Funds",
    shortName: "Withdraw",
    path: "/withdraw",
    icon: FaMoneyBill,
  },
  {
    name: "Transaction History",
    shortName: "History",
    path: "/transactions",
    icon: FaClock,
  },
];

export default sidebarItems;
