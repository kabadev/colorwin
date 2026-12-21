"use client";

import sidebarItems from "@/data/menu";
import { UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const Navbar = () => {
  return (
    <div className="border-b border-white/60 flex items-center justify-between fixed top-0 w-full backdrop-blur-md bg-white/75 shadow-sm h-[60px] md:h-[70px] px-3 md:px-32 z-50">
      <div className="flex items-center">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant={"ghost"} className="p-0 mr-2 hover:bg-transparent">
              <Menu className="h-6 w-6 cursor-pointer" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[320px] p-6 bg-slate-900 text-white border-r border-slate-800 flex flex-col justify-between">
            <div>
              <SheetHeader className="mb-6">
                <SheetTitle className="text-white flex items-center gap-2">
                  <Image
                    src="/cwinlogo1.png"
                    alt="Color Win Logo"
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                  <span className="text-xl font-bold bg-gradient-to-r from-violet-400 via-pink-400 to-red-400 bg-clip-text text-transparent">
                    Color Win
                  </span>
                </SheetTitle>
                <SheetDescription className="text-slate-400 text-left text-xs">
                  Access recharge, withdrawals, transaction history, and support.
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-2 mt-4">
                {sidebarItems.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.path}
                      className="flex items-center gap-4 px-4 py-3 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-all duration-200"
                    >
                      <IconComponent className="h-5 w-5 text-violet-400" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
            
            <div className="border-t border-slate-800 pt-4 text-center">
              <p className="text-slate-500 text-[10px]">Color Win v1.0.0 • All Rights Reserved</p>
            </div>
          </SheetContent>
        </Sheet>
        
        <Link href="/" className="flex items-center gap-1 ">
          <Image
            src="/cwinlogo1.png"
            alt="Salone Mall Logo"
            width={60}
            height={60}
            className="max-md:h-12 w-16 object-contain"
          />
          <span className="md:text-2xl font-bold text-lg hidden md:block">
            Color Win
          </span>
        </Link>
      </div>

      <UserButton />
    </div>
  );
};

export default Navbar;
