"use client";

import sidebarItems from "@/data/menu";
import { UserButton, useUser } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import { Menu, Shield } from "lucide-react";
import { useUserContext } from "@/context/userContext";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const Navbar = () => {
  const { currentUserDetail } = useUserContext();
  const { user: clerkUser } = useUser();
  const isAdmin =
    Boolean(currentUserDetail?.isAdmin) ||
    (clerkUser?.publicMetadata as any)?.role === "admin";

  return (
    <div className="border-b border-white/60 flex items-center justify-between fixed top-0 w-full backdrop-blur-md bg-white/75 shadow-sm h-[60px] md:h-[70px] px-3 md:px-32 z-50">
      <div className="flex items-center">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant={"ghost"} className="p-0 mr-2 hover:bg-transparent">
              <Menu className="h-6 w-6 cursor-pointer" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[320px] p-6 bg-white/95 backdrop-blur-xl text-gray-900 border-r border-gray-200 flex flex-col justify-between">
            <div>
              <SheetHeader className="mb-6">
                <SheetTitle className="text-gray-900 flex items-center gap-2">
                  <Image
                    src="/cwinlogo1.png"
                    alt="Color Win Logo"
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                  <span className="text-xl font-bold text-primary">
                    Color Win
                  </span>
                </SheetTitle>
                <SheetDescription className="text-gray-500 text-left text-xs">
                  Access recharge, withdrawals, transaction history, and game rules.
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-1.5 mt-4">
                {sidebarItems.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.path}
                      className="flex items-center gap-4 px-4 py-3 rounded-xl text-gray-700 hover:text-primary hover:bg-gray-100 transition-all duration-200"
                    >
                      <IconComponent className="h-5 w-5 text-primary" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  );
                })}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-4 px-4 py-3 rounded-xl text-primary bg-primary/10 hover:bg-primary/15 transition-all duration-200 font-semibold"
                  >
                    <Shield className="h-5 w-5 text-primary" />
                    <span>Admin Panel</span>
                  </Link>
                )}
              </div>
            </div>
            
            <div className="border-t border-gray-200 pt-4 text-center">
              <p className="text-gray-400 text-[10px]">Color Win v1.0.0 • All Rights Reserved</p>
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
