"use client";

import sidebarItems from "@/data/menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

const Footer = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-center h-[64px] md:h-[70px] px-0 md:px-4">
      <div className="w-full md:w-[60%] max-w-2xl bg-primary rounded-t-2xl max-md:border-t h-full shadow-lg">
        <div className="grid grid-cols-4 h-full w-full items-center">
          {sidebarItems.slice(0, 4).map((item) => {
            const isActive =
              item.path === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.path);

            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex flex-col items-center justify-center gap-1 h-full px-1 sm:px-3 transition-opacity ${
                  isActive
                    ? "text-white font-semibold opacity-100"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <item.icon className="text-lg sm:text-xl shrink-0" />
                <span className="text-[10px] sm:text-xs leading-tight truncate max-w-full">
                  {item.shortName}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default Footer;
