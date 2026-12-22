"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { UserButton } from "@clerk/nextjs";
import {
  Activity,
  ArrowLeft,
  Coins,
  Gamepad2,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type AdminSection =
  | "dashboard"
  | "fraud"
  | "users"
  | "transactions"
  | "games"
  | "bets"
  | "settings";

export const ADMIN_NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "fraud", label: "Fraud Analysis", icon: ShieldAlert },
  { id: "users", label: "Users", icon: Users },
  { id: "transactions", label: "Transactions", icon: Activity },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "bets", label: "Bets", icon: Coins },
  { id: "settings", label: "Settings", icon: Settings },
];

interface AdminSidebarProps {
  activeSection: AdminSection;
  adminEmail?: string;
  highRiskCount?: number;
  mobileMenuOpen: boolean;
  onCloseMobile: () => void;
  onSelectSection?: (section: AdminSection) => void;
}

export default function AdminSidebar({
  activeSection,
  adminEmail,
  highRiskCount = 0,
  mobileMenuOpen,
  onCloseMobile,
  onSelectSection,
}: AdminSidebarProps) {
  const SidebarInner = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-primary p-1.5 shadow-[0_0_18px_rgba(0,0,0,0.12)] flex items-center justify-center">
              <Image
                src="/cwinlogo1.png"
                alt="Color Win"
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <div>
              <p className="font-extrabold text-base tracking-tight text-slate-900">
                Color Win
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                Admin Studio
              </p>
            </div>
          </Link>
          <Button
            size="icon"
            variant="ghost"
            className="lg:hidden rounded-xl"
            onClick={onCloseMobile}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="space-y-1.5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const itemClasses = `w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all ${
              isActive
                ? "bg-primary text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/75"
            }`;

            const badge =
              item.id === "fraud" && highRiskCount > 0 ? (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-red-100 text-red-600"
                  }`}
                >
                  {highRiskCount}
                </span>
              ) : null;

            if (onSelectSection) {
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectSection(item.id);
                    onCloseMobile();
                  }}
                  className={itemClasses}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {badge}
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={
                  item.id === "dashboard"
                    ? "/admin"
                    : `/admin?section=${item.id}`
                }
                onClick={onCloseMobile}
                className={itemClasses}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badge}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-white/60">
        <Link href="/">
          <Button
            variant="outline"
            className="w-full justify-start gap-2 rounded-2xl bg-white/70 border-white/80 text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Player App
          </Button>
        </Link>
        <div className="rounded-2xl bg-white/60 p-3 flex items-center gap-2.5">
          <UserButton />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              Administrator
            </p>
            {adminEmail && (
              <p className="text-[11px] text-slate-500 truncate">{adminEmail}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 w-64 bg-white/65 backdrop-blur-2xl border-r border-white/80 shadow-[4px_0_30px_rgba(99,102,241,0.06)] z-30">
        {SidebarInner}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white/90 backdrop-blur-2xl border-r border-white shadow-2xl z-10">
            {SidebarInner}
          </aside>
        </div>
      )}
    </>
  );
}
