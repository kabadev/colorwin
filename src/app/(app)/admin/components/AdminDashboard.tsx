"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Gamepad2,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  FraudAlertItem,
  adminAdjustReserve,
  adminToggleUserAdmin,
  adminToggleUserBan,
  adminUpdateUserBalance,
  getAdminBets,
  getAdminFraudAnalysis,
  getAdminGames,
  getAdminOverview,
  getAdminTransactions,
  getAdminUsers,
} from "@/actions/adminActions";
import { formatAmount, formatDate, formatTime } from "@/lib/utils";

const getColorClass = (color?: string | null) => {
  if (!color) return "bg-gray-400";
  switch (color.toLowerCase()) {
    case "red":
      return "bg-red-500";
    case "green":
      return "bg-green-500";
    case "violet":
      return "bg-violet-500";
    case "red,violet":
      return "bg-gradient-to-br from-violet-600 to-red-600";
    case "green,violet":
      return "bg-gradient-to-br from-violet-500 to-green-600";
    default:
      return "bg-gray-400";
  }
};

function PaginationBar({
  page,
  totalPages,
  total,
  loading,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  loading: boolean;
  onChange: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-between pt-3 border-t border-gray-200/70 text-xs sm:text-sm text-gray-600">
      <span>
        Total: <strong>{total}</strong> • Page {page} / {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 rounded-xl bg-white/70"
          disabled={page <= 1 || loading}
          onClick={() => onChange(Math.max(1, page - 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 rounded-xl bg-white/70"
          disabled={page >= totalPages || loading}
          onClick={() => onChange(Math.min(totalPages, page + 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const { toast } = useToast();

  // Overview state
  const [overview, setOverview] = useState<any>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Reserve modal state
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserveMode, setReserveMode] = useState<"add" | "deduct" | "set">("add");
  const [reserveAmount, setReserveAmount] = useState("");
  const [reserveSaving, setReserveSaving] = useState(false);

  // User balance modal state
  const [balanceUser, setBalanceUser] = useState<any>(null);
  const [balanceMode, setBalanceMode] = useState<"add" | "deduct" | "set">("add");
  const [balanceAmount, setBalanceAmount] = useState("");
  const [balanceSaving, setBalanceSaving] = useState(false);

  // Fraud state
  const [fraud, setFraud] = useState<{
    items: FraudAlertItem[];
    summary: { high: number; medium: number; low: number; sharedMobileCount: number };
    total: number;
    page: number;
    totalPages: number;
  }>({
    items: [],
    summary: { high: 0, medium: 0, low: 0, sharedMobileCount: 0 },
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [fraudLoading, setFraudLoading] = useState(true);
  const [fraudQuery, setFraudQuery] = useState({
    page: 1,
    search: "",
    severity: "all" as "all" | "high" | "medium" | "low",
    sortBy: "riskScore" as
      | "riskScore"
      | "totalWithdrawn"
      | "winRate"
      | "failedWithdrawals"
      | "balance",
    sortDir: "desc" as "asc" | "desc",
  });

  // Users state
  const [usersData, setUsersData] = useState({
    items: [] as any[],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersQuery, setUsersQuery] = useState({
    page: 1,
    search: "",
    status: "all" as "all" | "active" | "banned" | "admin",
    sortBy: "createdAt" as "createdAt" | "balance" | "email" | "username",
    sortDir: "desc" as "asc" | "desc",
  });

  // Transactions state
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

  // Games state
  const [gamesData, setGamesData] = useState({
    items: [] as any[],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [gamesLoading, setGamesLoading] = useState(true);
  const [gamesQuery, setGamesQuery] = useState({
    page: 1,
    search: "",
    color: "all" as "all" | "red" | "green" | "red,violet" | "green,violet",
    sortBy: "createdAt" as "createdAt" | "unit",
    sortDir: "desc" as "asc" | "desc",
  });

  // Bets state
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

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await getAdminOverview();
      setOverview(data);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadFraud = useCallback(async () => {
    setFraudLoading(true);
    try {
      const res = await getAdminFraudAnalysis({
        page: fraudQuery.page,
        pageSize: 10,
        search: fraudQuery.search,
        severity: fraudQuery.severity,
        sortBy: fraudQuery.sortBy,
        sortDir: fraudQuery.sortDir,
      });
      setFraud(res);
    } finally {
      setFraudLoading(false);
    }
  }, [fraudQuery]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await getAdminUsers({
        page: usersQuery.page,
        pageSize: 10,
        search: usersQuery.search,
        status: usersQuery.status,
        sortBy: usersQuery.sortBy,
        sortDir: usersQuery.sortDir,
      });
      setUsersData(res);
    } finally {
      setUsersLoading(false);
    }
  }, [usersQuery]);

  const loadTx = useCallback(async () => {
    setTxLoading(true);
    try {
      const res = await getAdminTransactions({
        page: txQuery.page,
        pageSize: 10,
        search: txQuery.search,
        type: txQuery.type,
        status: txQuery.status,
        sortBy: txQuery.sortBy,
        sortDir: txQuery.sortDir,
      });
      setTxData(res);
    } finally {
      setTxLoading(false);
    }
  }, [txQuery]);

  const loadGames = useCallback(async () => {
    setGamesLoading(true);
    try {
      const res = await getAdminGames({
        page: gamesQuery.page,
        pageSize: 10,
        search: gamesQuery.search,
        color: gamesQuery.color,
        sortBy: gamesQuery.sortBy,
        sortDir: gamesQuery.sortDir,
      });
      setGamesData(res);
    } finally {
      setGamesLoading(false);
    }
  }, [gamesQuery]);

  const loadBets = useCallback(async () => {
    setBetsLoading(true);
    try {
      const res = await getAdminBets({
        page: betsQuery.page,
        pageSize: 10,
        search: betsQuery.search,
        outcome: betsQuery.outcome,
        betType: betsQuery.betType,
        sortBy: betsQuery.sortBy,
        sortDir: betsQuery.sortDir,
      });
      setBetsData(res);
    } finally {
      setBetsLoading(false);
    }
  }, [betsQuery]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const t = setTimeout(loadFraud, 250);
    return () => clearTimeout(t);
  }, [loadFraud]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 250);
    return () => clearTimeout(t);
  }, [loadUsers]);

  useEffect(() => {
    const t = setTimeout(loadTx, 250);
    return () => clearTimeout(t);
  }, [loadTx]);

  useEffect(() => {
    const t = setTimeout(loadGames, 250);
    return () => clearTimeout(t);
  }, [loadGames]);

  useEffect(() => {
    const t = setTimeout(loadBets, 250);
    return () => clearTimeout(t);
  }, [loadBets]);

  const handleRefreshAll = () => {
    loadOverview();
    loadFraud();
    loadUsers();
    loadTx();
    loadGames();
    loadBets();
  };

  const handleSaveReserve = async () => {
    setReserveSaving(true);
    try {
      const res = await adminAdjustReserve(reserveMode, Number(reserveAmount));
      if (res.success) {
        toast({ title: "Reserve Updated", description: `New reserve: ${formatAmount(res.balance ?? 0)}` });
        setReserveOpen(false);
        setReserveAmount("");
        loadOverview();
      } else {
        toast({ variant: "destructive", title: "Error", description: res.message });
      }
    } finally {
      setReserveSaving(false);
    }
  };

  const handleSaveUserBalance = async () => {
    if (!balanceUser) return;
    setBalanceSaving(true);
    try {
      const res = await adminUpdateUserBalance(
        balanceUser._id,
        balanceMode,
        Number(balanceAmount)
      );
      if (res.success) {
        toast({ title: "Balance Updated", description: res.message });
        setBalanceUser(null);
        setBalanceAmount("");
        loadUsers();
        loadFraud();
      } else {
        toast({ variant: "destructive", title: "Error", description: res.message });
      }
    } finally {
      setBalanceSaving(false);
    }
  };

  const handleBanToggle = async (userId: string, currentlyBanned: boolean) => {
    const reason = !currentlyBanned
      ? window.prompt("Enter suspension reason (optional):", "Suspicious activity") ?? ""
      : "";
    const res = await adminToggleUserBan(userId, !currentlyBanned, reason);
    if (res.success) {
      toast({ title: res.message });
      loadUsers();
      loadFraud();
      loadOverview();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.message });
    }
  };

  const handleAdminToggle = async (userId: string, currentlyAdmin: boolean) => {
    const res = await adminToggleUserAdmin(userId, !currentlyAdmin);
    if (res.success) {
      toast({ title: res.message });
      loadUsers();
      loadOverview();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.message });
    }
  };

  return (
    <main className="w-full min-h-screen py-4 px-2 sm:px-6 bg-gradient-to-br from-gray-100 via-slate-100 to-violet-50/70">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Glass Header */}
        <div className="rounded-3xl bg-white/75 backdrop-blur-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
                Color Win Admin Panel
              </h1>
              <p className="text-xs text-gray-500">
                Signed in as {adminEmail} • Live Controls & Fraud Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              className="rounded-xl bg-white/70 gap-2"
              onClick={() => setReserveOpen(true)}
            >
              <Wallet className="h-4 w-4 text-primary" />
              Manage Reserve
            </Button>
            <Button
              className="rounded-xl gap-2"
              onClick={handleRefreshAll}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh All
            </Button>
          </div>
        </div>

        {/* KPI Glass Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl bg-white/75 backdrop-blur-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>System Reserve</span>
              <Coins className="h-4 w-4 text-primary" />
            </div>
            {overviewLoading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p className="text-lg font-extrabold text-gray-900">
                {formatAmount(overview?.reserveBalance || 0)}
              </p>
            )}
            <p className="text-[11px] text-gray-500">Payout pool</p>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Users</span>
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            {overviewLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-lg font-extrabold text-gray-900">
                {overview?.totalUsers || 0}
              </p>
            )}
            <p className="text-[11px] text-red-600">
              {overview?.bannedUsers || 0} suspended
            </p>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Recharges</span>
              <ArrowDownLeft className="h-4 w-4 text-green-600" />
            </div>
            {overviewLoading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p className="text-lg font-extrabold text-green-600">
                {formatAmount(overview?.totalRecharged || 0)}
              </p>
            )}
            <p className="text-[11px] text-gray-500">
              {overview?.rechargeCount || 0} completed
            </p>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Withdrawals</span>
              <ArrowUpRight className="h-4 w-4 text-blue-600" />
            </div>
            {overviewLoading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p className="text-lg font-extrabold text-blue-600">
                {formatAmount(overview?.totalWithdrawn || 0)}
              </p>
            )}
            <p className="text-[11px] text-gray-500">
              {overview?.withdrawCount || 0} completed
            </p>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Net Cashflow</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            {overviewLoading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p
                className={`text-lg font-extrabold ${
                  (overview?.netFlow || 0) >= 0
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {formatAmount(overview?.netFlow || 0)}
              </p>
            )}
            <p className="text-[11px] text-gray-500">
              Fees: {formatAmount(overview?.totalFees || 0)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>High Risk Alerts</span>
              <ShieldAlert className="h-4 w-4 text-red-500" />
            </div>
            <p className="text-lg font-extrabold text-red-600">
              {fraud.summary.high}
            </p>
            <p className="text-[11px] text-amber-600">
              {fraud.summary.medium} medium • {fraud.summary.sharedMobileCount} shared phones
            </p>
          </div>
        </div>

        {/* Main Glass Tabs Container */}
        <div className="rounded-3xl bg-white/75 backdrop-blur-xl p-4 sm:p-6">
          <Tabs defaultValue="fraud" className="w-full">
            <TabsList className="w-full flex flex-wrap h-auto gap-1.5 bg-gray-200/60 p-1.5 rounded-2xl">
              <TabsTrigger value="fraud" className="flex-1 min-w-[120px] rounded-xl gap-1.5">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                Fraud Analysis
              </TabsTrigger>
              <TabsTrigger value="users" className="flex-1 min-w-[100px] rounded-xl gap-1.5">
                <Users className="h-4 w-4" />
                Users
              </TabsTrigger>
              <TabsTrigger value="transactions" className="flex-1 min-w-[120px] rounded-xl gap-1.5">
                <Activity className="h-4 w-4" />
                Transactions
              </TabsTrigger>
              <TabsTrigger value="games" className="flex-1 min-w-[100px] rounded-xl gap-1.5">
                <Gamepad2 className="h-4 w-4" />
                Games
              </TabsTrigger>
              <TabsTrigger value="bets" className="flex-1 min-w-[100px] rounded-xl gap-1.5">
                <Coins className="h-4 w-4" />
                Bets
              </TabsTrigger>
            </TabsList>

            {/* ================= FRAUD ANALYSIS TAB ================= */}
            <TabsContent value="fraud" className="mt-5 space-y-4">
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search user, email, mobile, or fraud flag..."
                    value={fraudQuery.search}
                    onChange={(e) =>
                      setFraudQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80"
                  />
                </div>
                <Select
                  value={fraudQuery.severity}
                  onValueChange={(v: any) =>
                    setFraudQuery((q) => ({ ...q, page: 1, severity: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[150px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Severity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severities</SelectItem>
                    <SelectItem value="high">High Risk (≥70)</SelectItem>
                    <SelectItem value="medium">Medium Risk (40-69)</SelectItem>
                    <SelectItem value="low">Low Risk (&lt;40)</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={fraudQuery.sortBy}
                  onValueChange={(v: any) =>
                    setFraudQuery((q) => ({ ...q, page: 1, sortBy: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[170px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="riskScore">Sort: Risk Score</SelectItem>
                    <SelectItem value="totalWithdrawn">Sort: Withdrawn</SelectItem>
                    <SelectItem value="winRate">Sort: Win Rate</SelectItem>
                    <SelectItem value="failedWithdrawals">Sort: Failed Payouts</SelectItem>
                    <SelectItem value="balance">Sort: Balance</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  className="rounded-xl bg-white/80 gap-1.5"
                  onClick={() =>
                    setFraudQuery((q) => ({
                      ...q,
                      sortDir: q.sortDir === "desc" ? "asc" : "desc",
                    }))
                  }
                >
                  <ArrowUpDown className="h-4 w-4" />
                  {fraudQuery.sortDir.toUpperCase()}
                </Button>
              </div>

              <div className="rounded-2xl bg-white/80 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Risk</TableHead>
                      <TableHead>Detected Signals</TableHead>
                      <TableHead>Win Rate</TableHead>
                      <TableHead>Cashflow (SLE)</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fraudLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          Analyzing fraud signals...
                        </TableCell>
                      </TableRow>
                    ) : fraud.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          No matching accounts found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      fraud.items.map((item) => (
                        <TableRow key={item.userId}>
                          <TableCell>
                            <p className="font-semibold text-sm text-gray-900">
                              {item.email}
                            </p>
                            <p className="text-xs text-gray-500">
                              Bal: {formatAmount(item.balance)}
                              {item.isBanned ? " • SUSPENDED" : ""}
                            </p>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                item.severity === "high"
                                  ? "destructive"
                                  : item.severity === "medium"
                                    ? "outline"
                                    : "secondary"
                              }
                              className={
                                item.severity === "medium"
                                  ? "bg-amber-100 text-amber-800 border-amber-300"
                                  : item.severity === "low"
                                    ? "bg-green-100 text-green-700"
                                    : ""
                              }
                            >
                              {item.riskScore}/100 ({item.severity})
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            {item.flags.length === 0 ? (
                              <span className="text-xs text-gray-400">
                                No anomalies detected
                              </span>
                            ) : (
                              <ul className="space-y-1 text-xs text-red-700">
                                {item.flags.map((f, idx) => (
                                  <li key={idx}>• {f}</li>
                                ))}
                              </ul>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            <strong>{item.winRate}%</strong> ({item.totalBets} bets)
                          </TableCell>
                          <TableCell className="text-xs space-y-0.5">
                            <p className="text-green-700">
                              In: {formatAmount(item.totalRecharged)}
                            </p>
                            <p className="text-blue-700">
                              Out: {formatAmount(item.totalWithdrawn)}
                            </p>
                            {item.failedWithdrawals > 0 && (
                              <p className="text-red-600">
                                {item.failedWithdrawals} failed
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant={item.isBanned ? "outline" : "destructive"}
                              className="rounded-xl gap-1"
                              onClick={() => handleBanToggle(item.userId, item.isBanned)}
                            >
                              {item.isBanned ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Unban
                                </>
                              ) : (
                                <>
                                  <Ban className="h-3.5 w-3.5" /> Suspend
                                </>
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <PaginationBar
                page={fraud.page}
                totalPages={fraud.totalPages}
                total={fraud.total}
                loading={fraudLoading}
                onChange={(p) => setFraudQuery((q) => ({ ...q, page: p }))}
              />
            </TabsContent>

            {/* ================= USERS TAB ================= */}
            <TabsContent value="users" className="mt-5 space-y-4">
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search email, username, name, or Clerk ID..."
                    value={usersQuery.search}
                    onChange={(e) =>
                      setUsersQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80"
                  />
                </div>
                <Select
                  value={usersQuery.status}
                  onValueChange={(v: any) =>
                    setUsersQuery((q) => ({ ...q, page: 1, status: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[150px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="banned">Suspended</SelectItem>
                    <SelectItem value="admin">Admins</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={usersQuery.sortBy}
                  onValueChange={(v: any) =>
                    setUsersQuery((q) => ({ ...q, page: 1, sortBy: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[160px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Sort: Joined Date</SelectItem>
                    <SelectItem value="balance">Sort: Balance</SelectItem>
                    <SelectItem value="email">Sort: Email</SelectItem>
                    <SelectItem value="username">Sort: Username</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  className="rounded-xl bg-white/80 gap-1.5"
                  onClick={() =>
                    setUsersQuery((q) => ({
                      ...q,
                      sortDir: q.sortDir === "desc" ? "asc" : "desc",
                    }))
                  }
                >
                  <ArrowUpDown className="h-4 w-4" />
                  {usersQuery.sortDir.toUpperCase()}
                </Button>
              </div>

              <div className="rounded-2xl bg-white/80 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Balance</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Controls</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usersLoading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                          Loading users...
                        </TableCell>
                      </TableRow>
                    ) : usersData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                          No users found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      usersData.items.map((u) => (
                        <TableRow key={u._id}>
                          <TableCell>
                            <p className="font-semibold text-sm text-gray-900">
                              {u.email}
                            </p>
                            <p className="text-xs text-gray-500">
                              {u.username || u.firstName || "—"} •{" "}
                              <span className="font-mono">{u.clerkId}</span>
                            </p>
                          </TableCell>
                          <TableCell className="font-bold text-primary">
                            {formatAmount(u.balance || 0)}
                          </TableCell>
                          <TableCell className="space-x-1">
                            {u.isBanned ? (
                              <Badge variant="destructive">Suspended</Badge>
                            ) : (
                              <Badge className="bg-green-100 text-green-700">
                                Active
                              </Badge>
                            )}
                            {u.isAdmin && (
                              <Badge variant="outline" className="border-primary text-primary">
                                Admin
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-xl text-xs"
                                onClick={() => {
                                  setBalanceUser(u);
                                  setBalanceMode("add");
                                  setBalanceAmount("");
                                }}
                              >
                                Balance
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-xl text-xs"
                                onClick={() => handleAdminToggle(u._id, Boolean(u.isAdmin))}
                              >
                                {u.isAdmin ? "Revoke Admin" : "Make Admin"}
                              </Button>
                              <Button
                                size="sm"
                                variant={u.isBanned ? "secondary" : "destructive"}
                                className="rounded-xl text-xs"
                                onClick={() => handleBanToggle(u._id, Boolean(u.isBanned))}
                              >
                                {u.isBanned ? "Unban" : "Ban"}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <PaginationBar
                page={usersData.page}
                totalPages={usersData.totalPages}
                total={usersData.total}
                loading={usersLoading}
                onChange={(p) => setUsersQuery((q) => ({ ...q, page: p }))}
              />
            </TabsContent>

            {/* ================= TRANSACTIONS TAB ================= */}
            <TabsContent value="transactions" className="mt-5 space-y-4">
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search user, Monime ref, mobile, or TX ID..."
                    value={txQuery.search}
                    onChange={(e) =>
                      setTxQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80"
                  />
                </div>
                <Select
                  value={txQuery.type}
                  onValueChange={(v: any) =>
                    setTxQuery((q) => ({ ...q, page: 1, type: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[140px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Type" />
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
                  <SelectTrigger className="w-full md:w-[150px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Status" />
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
                  <SelectTrigger className="w-full md:w-[145px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Sort: Date</SelectItem>
                    <SelectItem value="amount">Sort: Amount</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  className="rounded-xl bg-white/80 gap-1.5"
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
                      <TableHead>User</TableHead>
                      <TableHead>Type & Status</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Reference / Mobile</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {txLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          Loading transactions...
                        </TableCell>
                      </TableRow>
                    ) : txData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      txData.items.map((tx) => (
                        <TableRow key={tx._id}>
                          <TableCell>
                            <p className="font-semibold text-xs sm:text-sm text-gray-900">
                              {tx.userEmail}
                            </p>
                          </TableCell>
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
                                  ? "bg-green-100 text-green-700 capitalize"
                                  : "capitalize"
                              }
                            >
                              {tx.status || "completed"}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className={`font-bold ${
                              tx.type === "recharge"
                                ? "text-green-600"
                                : "text-blue-600"
                            }`}
                          >
                            {formatAmount(tx.amount)}
                          </TableCell>
                          <TableCell className="text-xs text-gray-600">
                            <p className="font-mono">
                              {tx.externalId || tx._id}
                            </p>
                            {tx.mobile && <p>+232 {tx.mobile}</p>}
                            {tx.failureReason && (
                              <p className="text-red-600">{tx.failureReason}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-xs text-gray-500">
                            <p>{formatDate(tx.createdAt)}</p>
                            <p>{formatTime(tx.createdAt)}</p>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <PaginationBar
                page={txData.page}
                totalPages={txData.totalPages}
                total={txData.total}
                loading={txLoading}
                onChange={(p) => setTxQuery((q) => ({ ...q, page: p }))}
              />
            </TabsContent>

            {/* ================= GAMES TAB ================= */}
            <TabsContent value="games" className="mt-5 space-y-4">
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search period or SN..."
                    value={gamesQuery.search}
                    onChange={(e) =>
                      setGamesQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80"
                  />
                </div>
                <Select
                  value={gamesQuery.color}
                  onValueChange={(v: any) =>
                    setGamesQuery((q) => ({ ...q, page: 1, color: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[170px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Color" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Colors</SelectItem>
                    <SelectItem value="green">Green</SelectItem>
                    <SelectItem value="red">Red</SelectItem>
                    <SelectItem value="green,violet">Green + Violet</SelectItem>
                    <SelectItem value="red,violet">Red + Violet</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={gamesQuery.sortBy}
                  onValueChange={(v: any) =>
                    setGamesQuery((q) => ({ ...q, page: 1, sortBy: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[145px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Sort: Date</SelectItem>
                    <SelectItem value="unit">Sort: Unit</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  className="rounded-xl bg-white/80 gap-1.5"
                  onClick={() =>
                    setGamesQuery((q) => ({
                      ...q,
                      sortDir: q.sortDir === "desc" ? "asc" : "desc",
                    }))
                  }
                >
                  <ArrowUpDown className="h-4 w-4" />
                  {gamesQuery.sortDir.toUpperCase()}
                </Button>
              </div>

              <div className="rounded-2xl bg-white/80 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead>SN</TableHead>
                      <TableHead>Unit / Color</TableHead>
                      <TableHead>Bets & Stake</TableHead>
                      <TableHead className="text-right">Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {gamesLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          Loading games...
                        </TableCell>
                      </TableRow>
                    ) : gamesData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No games found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      gamesData.items.map((g) => (
                        <TableRow key={g._id}>
                          <TableCell className="font-mono text-xs sm:text-sm font-semibold">
                            {g.period}
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            {g.sn}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{g.unit}</span>
                              <span
                                className={`inline-block w-4 h-4 rounded-full ${getColorClass(
                                  g.color
                                )}`}
                              />
                              <span className="text-xs text-gray-500 capitalize">
                                {g.color}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <p>
                              <strong>{g.betCount}</strong> bets ({g.winCount} wins)
                            </p>
                            <p className="text-gray-500">
                              Stake: {formatAmount(g.totalStake)}
                            </p>
                          </TableCell>
                          <TableCell className="text-right text-xs text-gray-500">
                            <p>{formatDate(g.createdAt)}</p>
                            <p>{formatTime(g.createdAt)}</p>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <PaginationBar
                page={gamesData.page}
                totalPages={gamesData.totalPages}
                total={gamesData.total}
                loading={gamesLoading}
                onChange={(p) => setGamesQuery((q) => ({ ...q, page: p }))}
              />
            </TabsContent>

            {/* ================= BETS TAB ================= */}
            <TabsContent value="bets" className="mt-5 space-y-4">
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search user email, Clerk ID, or selection..."
                    value={betsQuery.search}
                    onChange={(e) =>
                      setBetsQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80"
                  />
                </div>
                <Select
                  value={betsQuery.outcome}
                  onValueChange={(v: any) =>
                    setBetsQuery((q) => ({ ...q, page: 1, outcome: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[140px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Outcome" />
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
                  <SelectTrigger className="w-full md:w-[130px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Bet Type" />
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
                  <SelectTrigger className="w-full md:w-[145px] rounded-xl bg-white/80">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Sort: Date</SelectItem>
                    <SelectItem value="initAmount">Sort: Stake</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  className="rounded-xl bg-white/80 gap-1.5"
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
                      <TableHead>User</TableHead>
                      <TableHead>Selection</TableHead>
                      <TableHead>Stake & Fee</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {betsLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          Loading bets...
                        </TableCell>
                      </TableRow>
                    ) : betsData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No bets found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      betsData.items.map((b) => (
                        <TableRow key={b._id}>
                          <TableCell className="text-xs sm:text-sm font-medium">
                            {b.userEmail}
                          </TableCell>
                          <TableCell className="capitalize text-xs sm:text-sm">
                            {b.isColor ? `Color: ${b.selected}` : `Number: ${b.selected}`}
                          </TableCell>
                          <TableCell className="text-xs">
                            <p className="font-bold">
                              {formatAmount(b.initAmount || 0)}
                            </p>
                            <p className="text-gray-500">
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
                                  ? "bg-green-100 text-green-700"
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
                          <TableCell className="text-right text-xs text-gray-500">
                            <p>{formatDate(b.createdAt)}</p>
                            <p>{formatTime(b.createdAt)}</p>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <PaginationBar
                page={betsData.page}
                totalPages={betsData.totalPages}
                total={betsData.total}
                loading={betsLoading}
                onChange={(p) => setBetsQuery((q) => ({ ...q, page: p }))}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Reserve Adjustment Dialog */}
        <Dialog open={reserveOpen} onOpenChange={setReserveOpen}>
          <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md rounded-3xl bg-white/85 backdrop-blur-2xl border border-white/60">
            <DialogHeader>
              <DialogTitle>Manage System Reserve</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <p className="text-sm text-gray-600">
                Current Reserve:{" "}
                <strong className="text-primary">
                  {formatAmount(overview?.reserveBalance || 0)}
                </strong>
              </p>
              <Select
                value={reserveMode}
                onValueChange={(v: any) => setReserveMode(v)}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="add">Add to Reserve (+ SLE)</SelectItem>
                  <SelectItem value="deduct">Deduct from Reserve (- SLE)</SelectItem>
                  <SelectItem value="set">Set Exact Reserve (= SLE)</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="Amount in SLE"
                value={reserveAmount}
                onChange={(e) => setReserveAmount(e.target.value)}
                className="rounded-xl"
              />
              <Button
                className="w-full rounded-xl"
                disabled={reserveSaving || !reserveAmount}
                onClick={handleSaveReserve}
              >
                {reserveSaving ? "Updating..." : "Save Reserve"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* User Balance Adjustment Dialog */}
        <Dialog
          open={Boolean(balanceUser)}
          onOpenChange={(open) => !open && setBalanceUser(null)}
        >
          <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md rounded-3xl bg-white/85 backdrop-blur-2xl border border-white/60">
            <DialogHeader>
              <DialogTitle>Adjust User Balance</DialogTitle>
            </DialogHeader>
            {balanceUser && (
              <div className="space-y-4 pt-2">
                <div className="text-sm text-gray-600">
                  <p className="font-semibold text-gray-900">
                    {balanceUser.email}
                  </p>
                  <p>
                    Current Balance:{" "}
                    <strong className="text-primary">
                      {formatAmount(balanceUser.balance || 0)}
                    </strong>
                  </p>
                </div>
                <Select
                  value={balanceMode}
                  onValueChange={(v: any) => setBalanceMode(v)}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Credit (+ SLE)</SelectItem>
                    <SelectItem value="deduct">Debit (- SLE)</SelectItem>
                    <SelectItem value="set">Set Exact Balance (= SLE)</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Amount in SLE"
                  value={balanceAmount}
                  onChange={(e) => setBalanceAmount(e.target.value)}
                  className="rounded-xl"
                />
                <Button
                  className="w-full rounded-xl"
                  disabled={balanceSaving || !balanceAmount}
                  onClick={handleSaveUserBalance}
                >
                  {balanceSaving ? "Saving..." : "Update Balance"}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
