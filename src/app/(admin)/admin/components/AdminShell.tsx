"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { UserButton } from "@clerk/nextjs";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpDown,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Gamepad2,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
  adminApproveWithdrawal,
  adminPromoteByEmail,
  adminRejectWithdrawal,
  adminToggleUserAdmin,
  adminToggleUserBan,
  adminUpdatePlatformSettings,
  getAdminAuditLogs,
  getAdminBets,
  getAdminFraudAnalysis,
  getAdminGames,
  getAdminOverview,
  getAdminTransactions,
  getAdminUsers,
} from "@/actions/adminActions";
import { formatAmount, formatDate, formatTime } from "@/lib/utils";

import AdminSidebar, {
  ADMIN_NAV_ITEMS,
  AdminSection,
} from "./AdminSidebar";

const getColorClass = (color?: string | null) => {
  if (!color) return "bg-slate-400";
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
      return "bg-slate-400";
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
    <div className="flex items-center justify-between pt-4 border-t border-white/60 text-xs sm:text-sm text-slate-600">
      <span>
        Total: <strong className="text-slate-900">{total}</strong> • Page {page}{" "}
        of {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 rounded-xl bg-white/75 border-white/70"
          disabled={page <= 1 || loading}
          onClick={() => onChange(Math.max(1, page - 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 rounded-xl bg-white/75 border-white/70"
          disabled={page >= totalPages || loading}
          onClick={() => onChange(Math.min(totalPages, page + 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function AdminShell({
  adminEmail,
  initialSection,
}: {
  adminEmail: string;
  initialSection?: string;
}) {
  const { toast } = useToast();
  const validSections = new Set<AdminSection>([
    "dashboard",
    "fraud",
    "users",
    "transactions",
    "games",
    "bets",
    "settings",
  ]);
  const [activeSection, setActiveSection] = useState<AdminSection>(
    initialSection && validSections.has(initialSection as AdminSection)
      ? (initialSection as AdminSection)
      : "dashboard"
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Overview state
  const [overview, setOverview] = useState<any>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Reserve control state
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserveMode, setReserveMode] = useState<"add" | "deduct" | "set">("add");
  const [reserveAmount, setReserveAmount] = useState("");
  const [reserveSaving, setReserveSaving] = useState(false);

  // Add admin by email state
  const [promoteEmail, setPromoteEmail] = useState("");
  const [promoteSaving, setPromoteSaving] = useState(false);

  // Fee & policy settings state
  const [betFeeInput, setBetFeeInput] = useState("10");
  const [payinFeeInput, setPayinFeeInput] = useState("1.5");
  const [payoutFeeInput, setPayoutFeeInput] = useState("2");
  const [maxBetInput, setMaxBetInput] = useState("500");
  const [dailyWithdrawInput, setDailyWithdrawInput] = useState("5000");
  const [cooldownInput, setCooldownInput] = useState("5");
  const [approvalThresholdInput, setApprovalThresholdInput] = useState("1000");
  const [feeSaving, setFeeSaving] = useState(false);

  // Audit logs state
  const [auditData, setAuditData] = useState({
    items: [] as any[],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditQuery, setAuditQuery] = useState({ page: 1, search: "" });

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
      | "awaiting_approval"
      | "pending"
      | "processing"
      | "completed"
      | "failed"
      | "rejected"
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
      if (typeof data?.betFeePercent === "number") {
        setBetFeeInput(String(data.betFeePercent));
      }
      if (typeof data?.payinFeePercent === "number") {
        setPayinFeeInput(String(data.payinFeePercent));
      }
      if (typeof data?.payoutFeePercent === "number") {
        setPayoutFeeInput(String(data.payoutFeePercent));
      }
      if (typeof data?.maxBetAmount === "number") {
        setMaxBetInput(String(data.maxBetAmount));
      }
      if (typeof data?.dailyWithdrawLimit === "number") {
        setDailyWithdrawInput(String(data.dailyWithdrawLimit));
      }
      if (typeof data?.withdrawCooldownMinutes === "number") {
        setCooldownInput(String(data.withdrawCooldownMinutes));
      }
      if (typeof data?.withdrawApprovalThreshold === "number") {
        setApprovalThresholdInput(String(data.withdrawApprovalThreshold));
      }
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadFraud = useCallback(async () => {
    setFraudLoading(true);
    try {
      setFraud(
        await getAdminFraudAnalysis({
          page: fraudQuery.page,
          pageSize: 10,
          search: fraudQuery.search,
          severity: fraudQuery.severity,
          sortBy: fraudQuery.sortBy,
          sortDir: fraudQuery.sortDir,
        })
      );
    } finally {
      setFraudLoading(false);
    }
  }, [fraudQuery]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      setUsersData(
        await getAdminUsers({
          page: usersQuery.page,
          pageSize: 10,
          search: usersQuery.search,
          status: usersQuery.status,
          sortBy: usersQuery.sortBy,
          sortDir: usersQuery.sortDir,
        })
      );
    } finally {
      setUsersLoading(false);
    }
  }, [usersQuery]);

  const loadTx = useCallback(async () => {
    setTxLoading(true);
    try {
      setTxData(
        await getAdminTransactions({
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
  }, [txQuery]);

  const loadGames = useCallback(async () => {
    setGamesLoading(true);
    try {
      setGamesData(
        await getAdminGames({
          page: gamesQuery.page,
          pageSize: 10,
          search: gamesQuery.search,
          color: gamesQuery.color,
          sortBy: gamesQuery.sortBy,
          sortDir: gamesQuery.sortDir,
        })
      );
    } finally {
      setGamesLoading(false);
    }
  }, [gamesQuery]);

  const loadBets = useCallback(async () => {
    setBetsLoading(true);
    try {
      setBetsData(
        await getAdminBets({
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
  }, [betsQuery]);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    try {
      setAuditData(
        await getAdminAuditLogs({
          page: auditQuery.page,
          pageSize: 10,
          search: auditQuery.search,
        })
      );
    } finally {
      setAuditLoading(false);
    }
  }, [auditQuery]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const t = setTimeout(loadAudit, 200);
    return () => clearTimeout(t);
  }, [loadAudit]);

  useEffect(() => {
    const t = setTimeout(loadFraud, 200);
    return () => clearTimeout(t);
  }, [loadFraud]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  useEffect(() => {
    const t = setTimeout(loadTx, 200);
    return () => clearTimeout(t);
  }, [loadTx]);

  useEffect(() => {
    const t = setTimeout(loadGames, 200);
    return () => clearTimeout(t);
  }, [loadGames]);

  useEffect(() => {
    const t = setTimeout(loadBets, 200);
    return () => clearTimeout(t);
  }, [loadBets]);

  const handleRefreshAll = () => {
    loadOverview();
    loadFraud();
    loadUsers();
    loadTx();
    loadGames();
    loadBets();
    loadAudit();
  };

  const handleSaveReserve = async () => {
    setReserveSaving(true);
    try {
      const res = await adminAdjustReserve(reserveMode, Number(reserveAmount));
      if (res.success) {
        toast({
          title: "Reserve Updated",
          description: `New reserve: ${formatAmount(res.balance ?? 0)}`,
        });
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

  const handlePromoteByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteEmail.trim()) return;
    setPromoteSaving(true);
    try {
      const res = await adminPromoteByEmail(promoteEmail);
      if (res.success) {
        toast({ title: "Admin Added", description: res.message });
        setPromoteEmail("");
        loadUsers();
        loadOverview();
      } else {
        toast({ variant: "destructive", title: "Error", description: res.message });
      }
    } finally {
      setPromoteSaving(false);
    }
  };

  const handleSaveFees = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeeSaving(true);
    try {
      const res = await adminUpdatePlatformSettings({
        betFeePercent: Number(betFeeInput),
        payinFeePercent: Number(payinFeeInput),
        payoutFeePercent: Number(payoutFeeInput),
        maxBetAmount: Number(maxBetInput),
        dailyWithdrawLimit: Number(dailyWithdrawInput),
        withdrawCooldownMinutes: Number(cooldownInput),
        withdrawApprovalThreshold: Number(approvalThresholdInput),
      });
      if (res.success) {
        toast({ title: "Settings Saved", description: res.message });
        loadOverview();
        loadAudit();
      } else {
        toast({ variant: "destructive", title: "Error", description: res.message });
      }
    } finally {
      setFeeSaving(false);
    }
  };

  const handleApproveWithdrawal = async (txId: string) => {
    const res = await adminApproveWithdrawal(txId);
    if (res.success) {
      toast({ title: "Withdrawal Approved", description: res.message });
      loadTx();
      loadOverview();
      loadAudit();
    } else {
      toast({ variant: "destructive", title: "Approval Failed", description: res.message });
      loadTx();
    }
  };

  const handleRejectWithdrawal = async (txId: string) => {
    const reason = window.prompt("Rejection reason (optional):", "Policy review") ?? "";
    const res = await adminRejectWithdrawal(txId, reason);
    if (res.success) {
      toast({ title: "Withdrawal Rejected", description: res.message });
      loadTx();
      loadOverview();
      loadAudit();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.message });
    }
  };

  const handleBanToggle = async (userId: string, currentlyBanned: boolean) => {
    const reason = !currentlyBanned
      ? window.prompt("Suspension reason (optional):", "Suspicious activity") ?? ""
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
      toast({ title: "Role Updated", description: res.message });
      loadUsers();
      loadOverview();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.message });
    }
  };

  const glassCard =
    "rounded-3xl bg-white/70 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(99,102,241,0.08)]";

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar
        activeSection={activeSection}
        adminEmail={adminEmail}
        highRiskCount={fraud.summary.high}
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectSection={setActiveSection}
      />

      {/* Main Content Area */}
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
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 capitalize">
                {ADMIN_NAV_ITEMS.find((n) => n.id === activeSection)?.label}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Real-time controls, financial telemetry &amp; fraud intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl bg-white/75 border-white/80 gap-1.5"
              onClick={() => setReserveOpen(true)}
            >
              <Wallet className="h-4 w-4 text-primary" />
              <span className="hidden sm:inline">Reserve</span>
            </Button>
            <Button
              size="sm"
              className="rounded-xl bg-primary hover:bg-primary/90 text-white gap-1.5"
              onClick={handleRefreshAll}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
          {/* ================= DASHBOARD ================= */}
          {activeSection === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-violet-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>System Reserve Pool</span>
                    <Coins className="h-4 w-4 text-violet-600" />
                  </div>
                  {overviewLoading ? (
                    <Skeleton className="h-8 w-32 mt-2" />
                  ) : (
                    <p className="text-2xl font-extrabold text-slate-900 mt-2">
                      {formatAmount(overview?.reserveBalance || 0)}
                    </p>
                  )}
                  <button
                    onClick={() => setReserveOpen(true)}
                    className="mt-2 text-xs font-semibold text-violet-600 hover:underline"
                  >
                    Adjust reserve →
                  </button>
                </div>

                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Total Users Balance</span>
                    <Wallet className="h-4 w-4 text-indigo-600" />
                  </div>
                  {overviewLoading ? (
                    <Skeleton className="h-8 w-32 mt-2" />
                  ) : (
                    <p className="text-2xl font-extrabold text-indigo-700 mt-2">
                      {formatAmount(overview?.totalUsersBalance || 0)}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    Combined wallet liability across {overview?.totalUsers || 0} users
                  </p>
                </div>

                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Total Recharges</span>
                    <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                  </div>
                  {overviewLoading ? (
                    <Skeleton className="h-8 w-32 mt-2" />
                  ) : (
                    <p className="text-2xl font-extrabold text-emerald-600 mt-2">
                      {formatAmount(overview?.totalRecharged || 0)}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {overview?.rechargeCount || 0} completed deposits
                  </p>
                </div>

                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sky-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Total Withdrawals</span>
                    <ArrowUpRight className="h-4 w-4 text-sky-600" />
                  </div>
                  {overviewLoading ? (
                    <Skeleton className="h-8 w-32 mt-2" />
                  ) : (
                    <p className="text-2xl font-extrabold text-sky-600 mt-2">
                      {formatAmount(overview?.totalWithdrawn || 0)}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {overview?.withdrawCount || 0} completed payouts
                  </p>
                </div>

                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-fuchsia-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Net Cashflow & Fees</span>
                    <TrendingUp className="h-4 w-4 text-fuchsia-600" />
                  </div>
                  {overviewLoading ? (
                    <Skeleton className="h-8 w-32 mt-2" />
                  ) : (
                    <p
                      className={`text-2xl font-extrabold mt-2 ${
                        (overview?.netFlow || 0) >= 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }`}
                    >
                      {formatAmount(overview?.netFlow || 0)}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    Bet Fees: {formatAmount(overview?.totalFees || 0)} • Payout Fees:{" "}
                    {formatAmount(overview?.totalPayoutFees || 0)}
                  </p>
                </div>

                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Total Players</span>
                    <Users className="h-4 w-4 text-blue-600" />
                  </div>
                  {overviewLoading ? (
                    <Skeleton className="h-8 w-20 mt-2" />
                  ) : (
                    <p className="text-2xl font-extrabold text-slate-900 mt-2">
                      {overview?.totalUsers || 0}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {overview?.adminUsers || 0} admins •{" "}
                    <span className="text-red-600">
                      {overview?.bannedUsers || 0} suspended
                    </span>
                  </p>
                </div>

                <div className={`${glassCard} p-5 relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-red-500/15 blur-2xl" />
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Fraud Risk Radar</span>
                    <ShieldAlert className="h-4 w-4 text-red-500" />
                  </div>
                  <p className="text-2xl font-extrabold text-red-600 mt-2">
                    {fraud.summary.high} High Risk
                  </p>
                  <button
                    onClick={() => setActiveSection("fraud")}
                    className="mt-2 text-xs font-semibold text-red-600 hover:underline"
                  >
                    {fraud.summary.medium} medium •{" "}
                    {fraud.summary.sharedMobileCount} shared phones →
                  </button>
                </div>
              </div>

              {/* Quick Game & Bet Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`${glassCard} p-5 space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">
                      Game Rounds Overview
                    </h3>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-violet-600"
                      onClick={() => setActiveSection("games")}
                    >
                      View all →
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-2xl bg-white/75 p-3">
                      <p className="text-xs text-slate-500">Rounds</p>
                      <p className="text-xl font-extrabold text-slate-900">
                        {overview?.totalGames || 0}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50/80 p-3">
                      <p className="text-xs text-emerald-700">Bet Wins</p>
                      <p className="text-xl font-extrabold text-emerald-600">
                        {overview?.totalWins || 0}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-red-50/80 p-3">
                      <p className="text-xs text-red-700">Bet Losses</p>
                      <p className="text-xl font-extrabold text-red-600">
                        {overview?.totalLosses || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className={`${glassCard} p-5 space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">
                      Quick Admin Promotion
                    </h3>
                    <Shield className="h-4 w-4 text-violet-600" />
                  </div>
                  <p className="text-xs text-slate-500">
                    Grant admin privileges by email — automatically syncs{" "}
                    <code className="font-mono bg-slate-200/70 px-1 rounded">
                      publicMetadata.role = &quot;admin&quot;
                    </code>{" "}
                    in Clerk.
                  </p>
                  <form
                    onSubmit={handlePromoteByEmail}
                    className="flex gap-2"
                  >
                    <Input
                      type="email"
                      placeholder="user@example.com"
                      value={promoteEmail}
                      onChange={(e) => setPromoteEmail(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                    <Button
                      type="submit"
                      disabled={promoteSaving}
                      className="rounded-xl bg-primary hover:bg-primary/90 text-white shrink-0 gap-1.5"
                    >
                      <UserPlus className="h-4 w-4" />
                      {promoteSaving ? "Adding..." : "Add Admin"}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ================= FRAUD ANALYSIS ================= */}
          {activeSection === "fraud" && (
            <div className={`${glassCard} p-5 space-y-4`}>
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search user, email, mobile, or fraud flag..."
                    value={fraudQuery.search}
                    onChange={(e) =>
                      setFraudQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80 border-white"
                  />
                </div>
                <Select
                  value={fraudQuery.severity}
                  onValueChange={(v: any) =>
                    setFraudQuery((q) => ({ ...q, page: 1, severity: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[155px] rounded-xl bg-white/80 border-white">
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
                  <SelectTrigger className="w-full md:w-[175px] rounded-xl bg-white/80 border-white">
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
                  className="rounded-xl bg-white/80 border-white gap-1.5"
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
                        <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                          Analyzing fraud signals...
                        </TableCell>
                      </TableRow>
                    ) : fraud.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                          No matching accounts found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      fraud.items.map((item) => (
                        <TableRow key={item.userId}>
                          <TableCell>
                            <Link
                              href={`/admin/users/${item.userId}`}
                              className="font-semibold text-sm text-violet-700 hover:underline"
                            >
                              {item.email}
                            </Link>
                            <p className="text-xs text-slate-500">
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
                                    ? "bg-emerald-100 text-emerald-700"
                                    : ""
                              }
                            >
                              {item.riskScore}/100 ({item.severity})
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            {item.flags.length === 0 ? (
                              <span className="text-xs text-slate-400">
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
                            <p className="text-emerald-700">
                              In: {formatAmount(item.totalRecharged)}
                            </p>
                            <p className="text-sky-700">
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
            </div>
          )}

          {/* ================= USERS ================= */}
          {activeSection === "users" && (
            <div className={`${glassCard} p-5 space-y-4`}>
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search email, username, name, or Clerk ID..."
                    value={usersQuery.search}
                    onChange={(e) =>
                      setUsersQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80 border-white"
                  />
                </div>
                <Select
                  value={usersQuery.status}
                  onValueChange={(v: any) =>
                    setUsersQuery((q) => ({ ...q, page: 1, status: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[150px] rounded-xl bg-white/80 border-white">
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
                  <SelectTrigger className="w-full md:w-[160px] rounded-xl bg-white/80 border-white">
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
                  className="rounded-xl bg-white/80 border-white gap-1.5"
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
                      <TableHead>Role & Status</TableHead>
                      <TableHead className="text-right">Controls</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usersLoading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                          Loading users...
                        </TableCell>
                      </TableRow>
                    ) : usersData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                          No users found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      usersData.items.map((u) => (
                        <TableRow key={u._id}>
                          <TableCell>
                            <Link
                              href={`/admin/users/${u._id}`}
                              className="font-semibold text-sm text-violet-700 hover:underline"
                            >
                              {u.email}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {u.username || u.firstName || "—"} •{" "}
                              <span className="font-mono">{u.clerkId}</span>
                            </p>
                          </TableCell>
                          <TableCell className="font-bold text-violet-700">
                            {formatAmount(u.balance || 0)}
                          </TableCell>
                          <TableCell className="space-x-1">
                            {u.isBanned ? (
                              <Badge variant="destructive">Suspended</Badge>
                            ) : (
                              <Badge className="bg-emerald-100 text-emerald-700">
                                Active
                              </Badge>
                            )}
                            {u.isAdmin && (
                              <Badge
                                variant="outline"
                                className="border-violet-500 text-violet-700 bg-violet-50"
                              >
                                Admin (Clerk Synced)
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <Link href={`/admin/users/${u._id}`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="rounded-xl text-xs"
                                >
                                  View
                                </Button>
                              </Link>
                              <Select
                                value={u.isAdmin ? "admin" : "user"}
                                onValueChange={(role) =>
                                  handleAdminToggle(u._id, role !== "admin")
                                }
                              >
                                <SelectTrigger className="h-8 w-[105px] rounded-xl text-xs bg-white/80">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="user">Role: User</SelectItem>
                                  <SelectItem value="admin">Role: Admin</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                size="sm"
                                variant={u.isBanned ? "secondary" : "destructive"}
                                className="rounded-xl text-xs"
                                onClick={() =>
                                  handleBanToggle(u._id, Boolean(u.isBanned))
                                }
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
            </div>
          )}

          {/* ================= TRANSACTIONS ================= */}
          {activeSection === "transactions" && (
            <div className={`${glassCard} p-5 space-y-4`}>
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search user, Monime ref, mobile, or TX ID..."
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
                  <SelectTrigger className="w-full md:w-[150px] rounded-xl bg-white/80 border-white">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="awaiting_approval">Awaiting Approval</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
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
                  <SelectTrigger className="w-full md:w-[145px] rounded-xl bg-white/80 border-white">
                    <SelectValue placeholder="Sort by" />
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
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                          Loading transactions...
                        </TableCell>
                      </TableRow>
                    ) : txData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                          No transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      txData.items.map((tx) => (
                        <TableRow key={tx._id}>
                          <TableCell className="font-semibold text-xs sm:text-sm text-slate-900">
                            {tx.userEmail}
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
                                  ? "bg-emerald-100 text-emerald-700 capitalize"
                                  : "capitalize"
                              }
                            >
                              {tx.status || "completed"}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className={`font-bold ${
                              tx.type === "recharge"
                                ? "text-emerald-600"
                                : "text-sky-600"
                            }`}
                          >
                            {formatAmount(tx.amount)}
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
                            {tx.type === "withdraw" &&
                              tx.status === "awaiting_approval" && (
                                <div className="flex items-center justify-end gap-1.5 mt-2">
                                  <Button
                                    size="sm"
                                    className="h-7 px-2.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs"
                                    onClick={() => handleApproveWithdrawal(tx._id)}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="h-7 px-2.5 rounded-lg text-xs"
                                    onClick={() => handleRejectWithdrawal(tx._id)}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              )}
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
            </div>
          )}

          {/* ================= GAMES ================= */}
          {activeSection === "games" && (
            <div className={`${glassCard} p-5 space-y-4`}>
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search period or SN..."
                    value={gamesQuery.search}
                    onChange={(e) =>
                      setGamesQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                    }
                    className="pl-9 rounded-xl bg-white/80 border-white"
                  />
                </div>
                <Select
                  value={gamesQuery.color}
                  onValueChange={(v: any) =>
                    setGamesQuery((q) => ({ ...q, page: 1, color: v }))
                  }
                >
                  <SelectTrigger className="w-full md:w-[170px] rounded-xl bg-white/80 border-white">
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
                  <SelectTrigger className="w-full md:w-[145px] rounded-xl bg-white/80 border-white">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Sort: Date</SelectItem>
                    <SelectItem value="unit">Sort: Unit</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  className="rounded-xl bg-white/80 border-white gap-1.5"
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
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                          Loading games...
                        </TableCell>
                      </TableRow>
                    ) : gamesData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">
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
                              <span className="text-xs text-slate-500 capitalize">
                                {g.color}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <p>
                              <strong>{g.betCount}</strong> bets ({g.winCount} wins)
                            </p>
                            <p className="text-slate-500">
                              Stake: {formatAmount(g.totalStake)}
                            </p>
                          </TableCell>
                          <TableCell className="text-right text-xs text-slate-500">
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
            </div>
          )}

          {/* ================= BETS ================= */}
          {activeSection === "bets" && (
            <div className={`${glassCard} p-5 space-y-4`}>
              <div className="flex flex-col md:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search user email, Clerk ID, or selection..."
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
                  <SelectTrigger className="w-full md:w-[130px] rounded-xl bg-white/80 border-white">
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
                  <SelectTrigger className="w-full md:w-[145px] rounded-xl bg-white/80 border-white">
                    <SelectValue placeholder="Sort by" />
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
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                          Loading bets...
                        </TableCell>
                      </TableRow>
                    ) : betsData.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500">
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
              <PaginationBar
                page={betsData.page}
                totalPages={betsData.totalPages}
                total={betsData.total}
                loading={betsLoading}
                onChange={(p) => setBetsQuery((q) => ({ ...q, page: p }))}
              />
            </div>
          )}

          {/* ================= SETTINGS ================= */}
          {activeSection === "settings" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Add / Promote Admin */}
              <div className={`${glassCard} p-6 space-y-4`}>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Add Admin User (Clerk Sync)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Sets <code className="font-mono">publicMetadata.role = &quot;admin&quot;</code>{" "}
                      in Clerk &amp; updates MongoDB
                    </p>
                  </div>
                </div>
                <form onSubmit={handlePromoteByEmail} className="space-y-3">
                  <Input
                    type="email"
                    placeholder="Enter registered user's email..."
                    value={promoteEmail}
                    onChange={(e) => setPromoteEmail(e.target.value)}
                    className="rounded-xl bg-white/80 border-white"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={promoteSaving}
                    className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white"
                  >
                    {promoteSaving ? "Promoting..." : "Grant Admin Role"}
                  </Button>
                </form>
              </div>

              {/* System Reserve Control */}
              <div className={`${glassCard} p-6 space-y-4`}>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">
                      System Reserve Pool
                    </h3>
                    <p className="text-xs text-slate-500">
                      Current Reserve:{" "}
                      <strong className="text-violet-700">
                        {formatAmount(overview?.reserveBalance || 0)}
                      </strong>
                    </p>
                  </div>
                </div>
                <Button
                  className="w-full rounded-xl"
                  variant="outline"
                  onClick={() => setReserveOpen(true)}
                >
                  Open Reserve Manager
                </Button>
              </div>

              {/* Configurable Bet & Payout Fees */}
              <div className={`${glassCard} p-6 space-y-4 lg:col-span-2`}>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-fuchsia-100 text-fuchsia-600 flex items-center justify-center">
                    <Coins className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Fee &amp; Policy Configuration
                    </h3>
                    <p className="text-xs text-slate-500">
                      Configure fees, max bet exposure, withdrawal cooldown, daily cap, and admin approval threshold.
                    </p>
                  </div>
                </div>
                <form
                  onSubmit={handleSaveFees}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
                >
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Bet Fee (%)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      step="0.1"
                      value={betFeeInput}
                      onChange={(e) => setBetFeeInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Payin / Recharge Fee (%)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      step="0.1"
                      value={payinFeeInput}
                      onChange={(e) => setPayinFeeInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Payout / Withdraw Fee (%)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      step="0.1"
                      value={payoutFeeInput}
                      onChange={(e) => setPayoutFeeInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Max Bet Per Round (SLE)
                    </label>
                    <Input
                      type="number"
                      min="1"
                      max="100000"
                      value={maxBetInput}
                      onChange={(e) => setMaxBetInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Daily Withdraw Cap (SLE)
                    </label>
                    <Input
                      type="number"
                      min="10"
                      max="1000000"
                      value={dailyWithdrawInput}
                      onChange={(e) => setDailyWithdrawInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Withdraw Cooldown (min)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="1440"
                      value={cooldownInput}
                      onChange={(e) => setCooldownInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      Approval Threshold (SLE)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max="1000000"
                      value={approvalThresholdInput}
                      onChange={(e) => setApprovalThresholdInput(e.target.value)}
                      className="rounded-xl bg-white/80 border-white"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={feeSaving}
                    className="rounded-xl bg-primary hover:bg-primary/90 text-white"
                  >
                    {feeSaving ? "Saving..." : "Save Policy Settings"}
                  </Button>
                </form>
              </div>

              {/* Admin Audit Logs */}
              <div className={`${glassCard} p-6 space-y-4 lg:col-span-2`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Admin Audit Logs
                    </h3>
                    <p className="text-xs text-slate-500">
                      Immutable record of all reserve, fee, role, ban, and withdrawal actions.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                    <Input
                      placeholder="Search audit logs..."
                      value={auditQuery.search}
                      onChange={(e) =>
                        setAuditQuery((q) => ({ ...q, page: 1, search: e.target.value }))
                      }
                      className="pl-9 rounded-xl bg-white/80 border-white"
                    />
                  </div>
                </div>
                <div className="rounded-2xl bg-white/80 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Admin</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead className="text-right">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLoading ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-6 text-slate-500">
                            Loading audit logs...
                          </TableCell>
                        </TableRow>
                      ) : auditData.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-6 text-slate-500">
                            No audit entries yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        auditData.items.map((log) => (
                          <TableRow key={log._id}>
                            <TableCell className="text-xs font-medium">
                              {log.adminEmail}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-mono text-[11px]">
                                {log.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-slate-600 max-w-md">
                              {log.details}
                            </TableCell>
                            <TableCell className="text-right text-xs text-slate-500">
                              <p>{formatDate(log.createdAt)}</p>
                              <p>{formatTime(log.createdAt)}</p>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
                <PaginationBar
                  page={auditData.page}
                  totalPages={auditData.totalPages}
                  total={auditData.total}
                  loading={auditLoading}
                  onChange={(p) => setAuditQuery((q) => ({ ...q, page: p }))}
                />
              </div>

              {/* Platform Configuration Summary */}
              <div className={`${glassCard} p-6 space-y-3 lg:col-span-2`}>
                <h3 className="font-bold text-slate-900">
                  Platform Security & Payment Configuration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                  <div className="rounded-2xl bg-white/75 p-4">
                    <p className="text-xs text-slate-500">Monime API Version</p>
                    <p className="font-mono font-bold text-slate-900 mt-1">
                      caph.2025-08-23
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/75 p-4">
                    <p className="text-xs text-slate-500">Currency</p>
                    <p className="font-bold text-slate-900 mt-1">
                      SLE (Sierra Leone Leone)
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/75 p-4">
                    <p className="text-xs text-slate-500">Active Fee Rates</p>
                    <p className="font-bold text-slate-900 mt-1">
                      Bet {overview?.betFeePercent ?? 10}% • Payin{" "}
                      {overview?.payinFeePercent ?? 1.5}% • Payout{" "}
                      {overview?.payoutFeePercent ?? 2}%
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/75 p-4">
                    <p className="text-xs text-slate-500">Min Limits &amp; RNG</p>
                    <p className="font-bold text-slate-900 mt-1">
                      In SLE 10 • Out SLE 100 • CSPRNG
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Reserve Adjustment Dialog */}
      <Dialog open={reserveOpen} onOpenChange={setReserveOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md rounded-3xl bg-white/85 backdrop-blur-2xl border border-white/70">
          <DialogHeader>
            <DialogTitle>Manage System Reserve</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-slate-600">
              Current Reserve:{" "}
              <strong className="text-violet-700">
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
              className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white"
              disabled={reserveSaving || !reserveAmount}
              onClick={handleSaveReserve}
            >
              {reserveSaving ? "Updating..." : "Save Reserve"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
