import sidebarItems from "@/data/menu";
import Link from "next/link";
import React from "react";

const NavCategory = () => {
  return (
    <div className="flex items-center justify-center w-full h-[70px]">
      {sidebarItems.slice(0, 8).map((item, index) => (
        <div key={index}>
          <Link
            href={item.path}
            className="flex items-center gap-1 p-4 max-md:flex-col"
          >
            {item.name}
          </Link>
        </div>
      ))}
    </div>
  );
};

export default NavCategory;
