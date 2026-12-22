"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpDown,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  LayoutDashboard,
  Menu,
  Search,
  ShieldAlert,
  Trophy,
  Wallet,
} from "lucide-react";
import AdminSidebar from "../../../components/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import {
  adminToggleUserAdmin,
  adminToggleUserBan,
  getAdminUserBets,
  getAdminUserDetail,
  getAdminUserTransactions,
} from "@/actions/adminActions";
import { formatAmount, formatDate, formatTime } from "@/lib/utils";

const glassCard =
  "rounded-3xl bg-white/75 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(99,102,241,0.08)]";

export default function AdminUserDetailClient({
  initialData,
  adminEmail,
}: {
  initialData: any;
  adminEmail: string;
}) {
  const { toast } = useToast();
  const [detail, setDetail] = useState<any>(initialData);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Transactions tab state
  const [txData, setTxData] = useState({
    items: [] as any[],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [txLoading, setTxLoading] = useState(true);
  const [txQuery, setTxQuery] = useState({
    page: 1,
    search: "",
    type: "all" as "all" | "recharge" | "withdraw",
    status: "all" as
      | "all"
      | "pending"
      | "processing"
      | "completed"
      | "failed"
      | "expired"
      | "cancelled",
    sortBy: "createdAt" as "createdAt" | "amount",
    sortDir: "desc" as "asc" | "desc",
  });

  // Games / Bets tab state
  const [betsData, setBetsData] = useState({
    items: [] as any[],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [betsLoading, setBetsLoading] = useState(true);
  const [betsQuery, setBetsQuery] = useState({
    page: 1,
    search: "",
    outcome: "all" as "all" | "win" | "loss" | "pending",
    betType: "all" as "all" | "color" | "number",
    sortBy: "createdAt" as "createdAt" | "initAmount",
    sortDir: "desc" as "asc" | "desc",
  });

  const user = detail.user;
  const gameStats = detail.gameStats;
  const txStats = detail.txStats;
  const fraud = detail.fraud;

  const refreshDetail = useCallback(async () => {
    const updated = await getAdminUserDetail(user._id);
    if (updated) setDetail(updated);
  }, [user._id]);

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    try {
      setTxData(
        await getAdminUserTransactions(user._id, {
          page: txQuery.page,
          pageSize: 10,
          search: txQuery.search,
          type: txQuery.type,
          status: txQuery.status,
          sortBy: txQuery.sortBy,
          sortDir: txQuery.sortDir,
        })
      );
    } finally {
      setTxLoading(false);
    }
  }, [user._id, txQuery]);

  const loadBets = useCallback(async () => {
    setBetsLoading(true);
    try {
      setBetsData(
        await getAdminUserBets(user.clerkId, {
          page: betsQuery.page,
          pageSize: 10,
          search: betsQuery.search,
          outcome: betsQuery.outcome,
          betType: betsQuery.betType,
          sortBy: betsQuery.sortBy,
          sortDir: betsQuery.sortDir,
        })
      );
    } finally {
      setBetsLoading(false);
    }
  }, [user.clerkId, betsQuery]);

  useEffect(() => {
    const t = setTimeout(loadTransactions, 200);
    return () => clearTimeout(t);
  }, [loadTransactions]);

  useEffect(() => {
    const t = setTimeout(loadBets, 200);
    return () => clearTimeout(t);
  }, [loadBets]);

  const handleRoleChange = async (role: string) => {
    const makeAdmin = role === "admin";
    const res = await adminToggleUserAdmin(user._id, makeAdmin);
    if (res.success) {
      toast({ title: "Role Updated", description: res.message });
      refreshDetail();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.message });
    }
  };

  const handleBanToggle = async () => {
    const currentlyBanned = Boolean(user.isBanned);
    const reason = !currentlyBanned
      ? window.prompt("Suspension reason (optional):", "Suspicious activity") ?? ""
      : "";
    const res = await adminToggleUserBan(user._id, !currentlyBanned, reason);
    if (res.success) {
      toast({ title: res.message });
      refreshDetail();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.message });
    }
  };

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    user.email;

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar
        activeSection="users"
        adminEmail={adminEmail}
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 lg:pl-64 min-w-0">
        {/* Top Frosted Glass Header */}
        <header className="sticky top-0 z-20 px-4 sm:px-8 py-4 bg-white/55 backdrop-blur-xl border-b border-white/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="outline"
              className="lg:hidden rounded-xl bg-white/80 border-white"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link href="/admin?section=users">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl bg-white/80 border-white gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Users
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {displayName}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                {user.email}
              </p>
            </div>
          </div>

          <Badge
            variant={
              fraud.severity === "high"
                ? "destructive"
                : fraud.severity === "medium"
                  ? "outline"
                  : "secondary"
            }
            className={
              fraud.severity === "medium"
                ? "bg-amber-100 text-amber-800 border-amber-300"
                : fraud.severity === "low"
                  ? "bg-emerald-100 text-emerald-700"
                  : ""
            }
          >
            Risk: {fraud.riskScore}/100 ({fraud.severity})
          </Badge>
        </header>

        <main className="w-full p-4 sm:p-8 max-w-6xl mx-auto space-y-6">

      {/* User Profile Header Card */}
      <div
        className={`${glassCard} p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5`}
      >
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl overflow-hidden bg-violet-100 shrink-0 border-2 border-white shadow-md">
            <Image
              src={user.photo || "/cwinlogo1.png"}
              alt={displayName}
              width={64}
              height={64}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-slate-900">
                {displayName}
              </h1>
              {user.isBanned ? (
                <Badge variant="destructive">Suspended</Badge>
              ) : (
                <Badge className="bg-emerald-100 text-emerald-700">Active</Badge>
              )}
              {user.isAdmin && (
                <Badge
                  variant="outline"
                  className="border-violet-500 text-violet-700 bg-violet-50"
                >
                  Admin
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-600">{user.email}</p>
            <p className="text-xs font-mono text-slate-400 break-all">
              Clerk ID: {user.clerkId}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="rounded-2xl bg-violet-50/80 px-4 py-2 text-right">
            <p className="text-[11px] uppercase tracking-wider text-violet-600 font-semibold">
              Wallet Balance
            </p>
            <p className="text-xl font-extrabold text-violet-700">
              {formatAmount(user.balance || 0)}
            </p>
          </div>

          <Select
            value={user.isAdmin ? "admin" : "user"}
            onValueChange={handleRoleChange}
          >
            <SelectTrigger className="w-full sm:w-[130px] rounded-xl bg-white/80">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">Role: User</SelectItem>
              <SelectItem value="admin">Role: Admin</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant={user.isBanned ? "outline" : "destructive"}
            className="rounded-xl gap-1.5"
            onClick={handleBanToggle}
          >
            {user.isBanned ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Unban
              </>
            ) : (
              <>
                <Ban className="h-4 w-4" /> Suspend
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Tabs: Overview, Transactions, Games */}
      <div className={`${glassCard} p-4 sm:p-6`}>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-slate-200/60 p-1.5 rounded-2xl h-auto">
            <TabsTrigger value="overview" className="rounded-xl gap-2 py-2">
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="transactions" className="rounded-xl gap-2 py-2">
              <Activity className="h-4 w-4" />
              Transactions ({txStats.totalTransactions})
            </TabsTrigger>
            <TabsTrigger value="games" className="rounded-xl gap-2 py-2">
              <Gamepad2 className="h-4 w-4" />
              Games ({gameStats.totalPlayed})
            </TabsTrigger>
          </TabsList>

          {/* ================= OVERVIEW TAB ================= */}
          <TabsContent value="overview" className="mt-5 space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-white/80 p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Total Recharged</span>
                  <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="text-lg font-extrabold text-emerald-600">
                  {formatAmount(txStats.totalRecharged)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {txStats.rechargeCount} deposits
                </p>
              </div>

              <div className="rounded-2xl bg-white/80 p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Total Withdrawn</span>
                  <ArrowUpRight className="h-4 w-4 text-sky-600" />
                </div>
                <p className="text-lg font-extrabold text-sky-600">
                  {formatAmount(txStats.totalWithdrawn)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {txStats.withdrawCount} completed • {txStats.failedWithdrawals}{" "}
                  failed
                </p>
              </div>

              <div className="rounded-2xl bg-white/80 p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Games Played</span>
                  <Gamepad2 className="h-4 w-4 text-violet-600" />
                </div>
                <p className="text-lg font-extrabold text-slate-900">
                  {gameStats.totalPlayed}
                </p>
                <p className="text-[11px] text-slate-500">
                  Staked: {formatAmount(gameStats.totalStaked)}
                </p>
              </div>

              <div className="rounded-2xl bg-white/80 p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Win / Loss Record</span>
                  <Trophy className="h-4 w-4 text-amber-500" />
                </div>
                <p className="text-lg font-extrabold text-slate-900">
                  <span className="text-emerald-600">{gameStats.totalWins}W</span>{" "}
                  / <span className="text-red-600">{gameStats.totalLosses}L</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  {gameStats.winRate}% win rate
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Account Details */}
              <div className="rounded-2xl bg-white/80 p-5 space-y-3 text-sm">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-violet-600" />
                  Account Details
                </h3>
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">User ID</span>
                    <span className="font-mono text-xs">{user._id}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Username</span>
                    <span className="font-medium">{user.username || "—"}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Net Cashflow</span>
                    <span className="font-semibold">
                      {formatAmount(txStats.netDeposit)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Total Bet Fees Paid</span>
                    <span className="font-medium">
                      {formatAmount(gameStats.totalFees)}
                    </span>
                  </div>
                  {user.createdAt && (
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Joined</span>
                      <span className="font-medium">
                        {formatDate(user.createdAt)} •{" "}
                        {formatTime(user.createdAt)}
                      </span>
                    </div>
                  )}
                  {user.isBanned && user.banReason && (
                    <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">
                      <strong>Suspension Reason:</strong> {user.banReason}
                    </div>
                  )}
                </div>
              </div>

              {/* Fraud & Risk Panel */}
              <div className="rounded-2xl bg-white/80 p-5 space-y-3 text-sm">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-red-500" />
                  Fraud &amp; Risk Assessment
                </h3>
                <div className="flex items-center justify-between rounded-xl bg-slate-100/80 p-3">
                  <span className="text-xs font-medium text-slate-600">
                    Computed Risk Score
                  </span>
                  <span className="text-lg font-extrabold text-slate-900">
                    {fraud.riskScore} / 100
                  </span>
                </div>
                {fraud.flags.length === 0 ? (
                  <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3">
                    No fraud anomalies detected for this account.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs text-red-700 bg-red-50 rounded-xl p-3.5">
                    {fraud.flags.map((flag: string, i: number) => (
                      <li key={i}>• {flag}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ================= TRANSACTIONS TAB ================= */}
          <TabsContent value="transactions" className="mt-5 space-y-4">
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  placeholder="Search Monime ref, mobile, or failure reason..."
                  value={txQuery.search}
                  onChange={(e) =>
                    setTxQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                  }
                  className="pl-9 rounded-xl bg-white/80 border-white"
                />
              </div>
              <Select
                value={txQuery.type}
                onValueChange={(v: any) =>
                  setTxQuery((q) => ({ ...q, page: 1, type: v }))
                }
              >
                <SelectTrigger className="w-full md:w-[140px] rounded-xl bg-white/80 border-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="recharge">Recharge</SelectItem>
                  <SelectItem value="withdraw">Withdraw</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={txQuery.status}
                onValueChange={(v: any) =>
                  setTxQuery((q) => ({ ...q, page: 1, status: v }))
                }
              >
                <SelectTrigger className="w-full md:w-[150px] rounded-xl bg-white/80 border-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={txQuery.sortBy}
                onValueChange={(v: any) =>
                  setTxQuery((q) => ({ ...q, page: 1, sortBy: v }))
                }
              >
                <SelectTrigger className="w-full md:w-[140px] rounded-xl bg-white/80 border-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Sort: Date</SelectItem>
                  <SelectItem value="amount">Sort: Amount</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                className="rounded-xl bg-white/80 border-white gap-1.5"
                onClick={() =>
                  setTxQuery((q) => ({
                    ...q,
                    sortDir: q.sortDir === "desc" ? "asc" : "desc",
                  }))
                }
              >
                <ArrowUpDown className="h-4 w-4" />
                {txQuery.sortDir.toUpperCase()}
              </Button>
            </div>

            <div className="rounded-2xl bg-white/80 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type &amp; Status</TableHead>
                    <TableHead>Amount &amp; Fee</TableHead>
                    <TableHead>Reference / Mobile</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {txLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                        Loading transactions...
                      </TableCell>
                    </TableRow>
                  ) : txData.items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                        No transactions found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    txData.items.map((tx) => (
                      <TableRow key={tx._id}>
                        <TableCell className="space-x-1">
                          <Badge variant="outline" className="capitalize">
                            {tx.type}
                          </Badge>
                          <Badge
                            variant={
                              tx.status === "completed"
                                ? "secondary"
                                : tx.status === "failed" ||
                                    tx.status === "expired" ||
                                    tx.status === "cancelled"
                                  ? "destructive"
                                  : "outline"
                            }
                            className={
                              tx.status === "completed"
                                ? "bg-emerald-100 text-emerald-700 capitalize"
                                : "capitalize"
                            }
                          >
                            {tx.status || "completed"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          <p
                            className={`font-bold text-sm ${
                              tx.type === "recharge"
                                ? "text-emerald-600"
                                : "text-sky-600"
                            }`}
                          >
                            {formatAmount(tx.amount)}
                          </p>
                          {typeof tx.fee === "number" && tx.fee > 0 && (
                            <p className="text-slate-500">
                              Fee: {formatAmount(tx.fee)}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">
                          <p className="font-mono">{tx.externalId || tx._id}</p>
                          {tx.mobile && <p>+232 {tx.mobile}</p>}
                          {tx.failureReason && (
                            <p className="text-red-600">{tx.failureReason}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-xs text-slate-500">
                          <p>{formatDate(tx.createdAt)}</p>
                          <p>{formatTime(tx.createdAt)}</p>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                Total: <strong>{txData.total}</strong> • Page {txData.page} /{" "}
                {txData.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl"
                  disabled={txData.page <= 1 || txLoading}
                  onClick={() =>
                    setTxQuery((q) => ({ ...q, page: Math.max(1, q.page - 1) }))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl"
                  disabled={txData.page >= txData.totalPages || txLoading}
                  onClick={() =>
                    setTxQuery((q) => ({
                      ...q,
                      page: Math.min(txData.totalPages, q.page + 1),
                    }))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* ================= GAMES TAB ================= */}
          <TabsContent value="games" className="mt-5 space-y-4">
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  placeholder="Search selection (e.g. red, green, 5)..."
                  value={betsQuery.search}
                  onChange={(e) =>
                    setBetsQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                  }
                  className="pl-9 rounded-xl bg-white/80 border-white"
                />
              </div>
              <Select
                value={betsQuery.outcome}
                onValueChange={(v: any) =>
                  setBetsQuery((q) => ({ ...q, page: 1, outcome: v }))
                }
              >
                <SelectTrigger className="w-full md:w-[140px] rounded-xl bg-white/80 border-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Outcomes</SelectItem>
                  <SelectItem value="win">Wins</SelectItem>
                  <SelectItem value="loss">Losses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={betsQuery.betType}
                onValueChange={(v: any) =>
                  setBetsQuery((q) => ({ ...q, page: 1, betType: v }))
                }
              >
                <SelectTrigger className="w-full md:w-[130px] rounded-xl bg-white/80 border-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="color">Color</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={betsQuery.sortBy}
                onValueChange={(v: any) =>
                  setBetsQuery((q) => ({ ...q, page: 1, sortBy: v }))
                }
              >
                <SelectTrigger className="w-full md:w-[140px] rounded-xl bg-white/80 border-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Sort: Date</SelectItem>
                  <SelectItem value="initAmount">Sort: Stake</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                className="rounded-xl bg-white/80 border-white gap-1.5"
                onClick={() =>
                  setBetsQuery((q) => ({
                    ...q,
                    sortDir: q.sortDir === "desc" ? "asc" : "desc",
                  }))
                }
              >
                <ArrowUpDown className="h-4 w-4" />
                {betsQuery.sortDir.toUpperCase()}
              </Button>
            </div>

            <div className="rounded-2xl bg-white/80 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Selection</TableHead>
                    <TableHead>Stake &amp; Fee</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {betsLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                        Loading game history...
                      </TableCell>
                    </TableRow>
                  ) : betsData.items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                        No games found for this user.
                      </TableCell>
                    </TableRow>
                  ) : (
                    betsData.items.map((b) => (
                      <TableRow key={b._id}>
                        <TableCell className="capitalize font-medium text-sm">
                          {b.isColor
                            ? `Color: ${b.selected}`
                            : `Number: ${b.selected}`}
                        </TableCell>
                        <TableCell className="text-xs">
                          <p className="font-bold">
                            {formatAmount(b.initAmount || 0)}
                          </p>
                          <p className="text-slate-500">
                            Fee: {formatAmount(b.fee || 0)}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              !b.isSelectable
                                ? "outline"
                                : b.isWin
                                  ? "secondary"
                                  : "destructive"
                            }
                            className={
                              b.isSelectable && b.isWin
                                ? "bg-emerald-100 text-emerald-700"
                                : ""
                            }
                          >
                            {!b.isSelectable
                              ? "Pending"
                              : b.isWin
                                ? `Win (${b.resultUnit})`
                                : `Loss (${b.resultUnit})`}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs text-slate-500">
                          <p>{formatDate(b.createdAt)}</p>
                          <p>{formatTime(b.createdAt)}</p>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                Total: <strong>{betsData.total}</strong> • Page {betsData.page}{" "}
                / {betsData.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl"
                  disabled={betsData.page <= 1 || betsLoading}
                  onClick={() =>
                    setBetsQuery((q) => ({
                      ...q,
                      page: Math.max(1, q.page - 1),
                    }))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-xl"
                  disabled={betsData.page >= betsData.totalPages || betsLoading}
                  onClick={() =>
                    setBetsQuery((q) => ({
                      ...q,
                      page: Math.min(betsData.totalPages, q.page + 1),
                    }))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
        </main>
      </div>
    </div>
  );
}
