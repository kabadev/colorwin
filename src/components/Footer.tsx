"use client";

import sidebarItems from "@/data/menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

const Footer = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-center h-[64px] md:h-[70px] px-2 pb-2 md:px-4">
      <div className="w-full md:w-[60%] max-w-2xl bg-primary/85 backdrop-blur-lg border border-white/25 rounded-2xl h-full shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
        <div className="grid grid-cols-4 h-full w-full items-center px-1">
          {sidebarItems.slice(0, 4).map((item) => {
            const isActive =
              item.path === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.path);

            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 sm:px-3 mx-0.5 rounded-xl transition-all ${
                  isActive
                    ? "bg-white/20 text-white font-semibold shadow-sm"
                    : "text-white/80 hover:text-white hover:bg-white/10"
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
