"use server";

import crypto from "crypto";
import mongoose from "mongoose";
import { clerkClient } from "@clerk/nextjs/server";
import { mongooseConnect } from "@/lib/mongoose";
import { requireAdmin } from "@/lib/adminAuth";
import User from "@/model/user";
import Game from "@/model/game";
import Bet from "@/model/bet";
import Transaction from "@/model/transaction";
import Reserve from "@/model/Reserve";
import PlatformSettings, { getPlatformSettings } from "@/model/settings";
import AdminAuditLog from "@/model/auditLog";
import {
  MonimePayout,
  monimeFetch,
  toE164SierraLeone,
} from "@/lib/monime";

async function logAdminAction(
  admin: { clerkId: string | null; email: string | null },
  action: string,
  targetType: string,
  targetId: string,
  details: string
) {
  try {
    await AdminAuditLog.create({
      adminClerkId: admin.clerkId || "unknown",
      adminEmail: admin.email || "unknown",
      action,
      targetType,
      targetId,
      details,
    });
  } catch (err) {
    console.error("Failed to write AdminAuditLog:", err);
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function safePagination(page?: number, pageSize?: number) {
  const p = Math.max(1, Math.floor(Number(page) || 1));
  const ps = Math.min(50, Math.max(5, Math.floor(Number(pageSize) || 10)));
  return { page: p, pageSize: ps };
}

export async function getAdminOverview() {
  await requireAdmin();
  await mongooseConnect();

  const [
    totalUsers,
    bannedUsers,
    adminUsers,
    totalGames,
    totalBets,
    totalWins,
    totalLosses,
    reserveDoc,
    txStats,
    betStakeAgg,
    usersBalanceAgg,
    settings,
    pendingApprovalsCount,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isBanned: true }),
    User.countDocuments({ isAdmin: true }),
    Game.countDocuments(),
    Bet.countDocuments(),
    Bet.countDocuments({ isSelectable: true, isWin: true }),
    Bet.countDocuments({ isSelectable: true, isWin: false }),
    Reserve.findOne().lean() as Promise<any>,
    Transaction.aggregate([
      { $match: { status: "completed" } },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
          totalFees: { $sum: { $ifNull: ["$fee", 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Bet.aggregate([
      {
        $group: {
          _id: null,
          totalStaked: { $sum: "$initAmount" },
          totalFees: { $sum: "$fee" },
        },
      },
    ]),
    User.aggregate([
      {
        $group: {
          _id: null,
          totalBalance: { $sum: { $ifNull: ["$balance", 0] } },
        },
      },
    ]),
    getPlatformSettings(),
    Transaction.countDocuments({
      type: "withdraw",
      status: "awaiting_approval",
    }),
  ]);

  const rechargeStat = txStats.find((t: any) => t._id === "recharge") || {
    total: 0,
    totalFees: 0,
    count: 0,
  };
  const withdrawStat = txStats.find((t: any) => t._id === "withdraw") || {
    total: 0,
    totalFees: 0,
    count: 0,
  };

  const totalRecharged = Math.round((rechargeStat.total || 0) * 100) / 100;
  const totalWithdrawn = Math.round((withdrawStat.total || 0) * 100) / 100;
  const totalPayoutFees = Math.round((withdrawStat.totalFees || 0) * 100) / 100;
  const netFlow = Math.round((totalRecharged - totalWithdrawn) * 100) / 100;
  const totalStaked =
    Math.round(((betStakeAgg?.[0]?.totalStaked || 0) as number) * 100) / 100;
  const totalFees =
    Math.round(((betStakeAgg?.[0]?.totalFees || 0) as number) * 100) / 100;
  const totalUsersBalance =
    Math.round(((usersBalanceAgg?.[0]?.totalBalance || 0) as number) * 100) /
    100;

  return {
    totalUsers,
    bannedUsers,
    adminUsers,
    totalGames,
    totalBets,
    totalWins,
    totalLosses,
    reserveBalance: Math.round(((reserveDoc?.balance || 0) as number) * 100) / 100,
    totalUsersBalance,
    totalRecharged,
    rechargeCount: rechargeStat.count || 0,
    totalWithdrawn,
    totalPayoutFees,
    withdrawCount: withdrawStat.count || 0,
    netFlow,
    totalStaked,
    totalFees,
    betFeePercent: settings.betFeePercent,
    payinFeePercent: settings.payinFeePercent,
    payoutFeePercent: settings.payoutFeePercent,
    maxBetAmount: settings.maxBetAmount,
    dailyWithdrawLimit: settings.dailyWithdrawLimit,
    withdrawCooldownMinutes: settings.withdrawCooldownMinutes,
    withdrawApprovalThreshold: settings.withdrawApprovalThreshold,
    pendingApprovalsCount,
  };
}

export async function adminUpdatePlatformSettings(input: {
  betFeePercent: number;
  payinFeePercent: number;
  payoutFeePercent: number;
  maxBetAmount?: number;
  dailyWithdrawLimit?: number;
  withdrawCooldownMinutes?: number;
  withdrawApprovalThreshold?: number;
}) {
  const admin = await requireAdmin();
  await mongooseConnect();

  const betFee = Math.round(Number(input.betFeePercent) * 100) / 100;
  const payinFee = Math.round(Number(input.payinFeePercent) * 100) / 100;
  const payoutFee = Math.round(Number(input.payoutFeePercent) * 100) / 100;

  if (!Number.isFinite(betFee) || betFee < 0 || betFee > 50) {
    return { success: false, message: "Bet fee must be between 0% and 50%" };
  }
  if (!Number.isFinite(payinFee) || payinFee < 0 || payinFee > 50) {
    return { success: false, message: "Payin fee must be between 0% and 50%" };
  }
  if (!Number.isFinite(payoutFee) || payoutFee < 0 || payoutFee > 50) {
    return { success: false, message: "Payout fee must be between 0% and 50%" };
  }

  const updateFields: Record<string, number> = {
    betFeePercent: betFee,
    payinFeePercent: payinFee,
    payoutFeePercent: payoutFee,
  };

  if (input.maxBetAmount !== undefined) {
    const v = Math.round(Number(input.maxBetAmount) * 100) / 100;
    if (!Number.isFinite(v) || v < 1 || v > 100000) {
      return { success: false, message: "Max bet must be between 1 and 100,000 SLE" };
    }
    updateFields.maxBetAmount = v;
  }
  if (input.dailyWithdrawLimit !== undefined) {
    const v = Math.round(Number(input.dailyWithdrawLimit) * 100) / 100;
    if (!Number.isFinite(v) || v < 10 || v > 1000000) {
      return { success: false, message: "Daily withdraw limit must be 10 - 1,000,000 SLE" };
    }
    updateFields.dailyWithdrawLimit = v;
  }
  if (input.withdrawCooldownMinutes !== undefined) {
    const v = Math.floor(Number(input.withdrawCooldownMinutes));
    if (!Number.isFinite(v) || v < 0 || v > 1440) {
      return { success: false, message: "Cooldown must be 0 - 1440 minutes" };
    }
    updateFields.withdrawCooldownMinutes = v;
  }
  if (input.withdrawApprovalThreshold !== undefined) {
    const v = Math.round(Number(input.withdrawApprovalThreshold) * 100) / 100;
    if (!Number.isFinite(v) || v < 0 || v > 1000000) {
      return { success: false, message: "Approval threshold must be 0 - 1,000,000 SLE" };
    }
    updateFields.withdrawApprovalThreshold = v;
  }

  const updated: any = await PlatformSettings.findOneAndUpdate(
    { key: "platform" },
    { $set: updateFields },
    { upsert: true, returnDocument: "after" }
  ).lean();

  await logAdminAction(
    admin,
    "settings_updated",
    "platform_settings",
    "platform",
    `Bet=${updated.betFeePercent}%, Payin=${updated.payinFeePercent}%, Payout=${updated.payoutFeePercent}%, MaxBet=${updated.maxBetAmount}, DailyCap=${updated.dailyWithdrawLimit}, Cooldown=${updated.withdrawCooldownMinutes}m, ApprovalThreshold=${updated.withdrawApprovalThreshold}`
  );

  return {
    success: true,
    settings: updated,
    message: "Platform policy & fee settings saved",
  };
}

export async function adminAdjustReserve(
  mode: "add" | "deduct" | "set",
  rawAmount: number
) {
  const admin = await requireAdmin();
  await mongooseConnect();

  const amount = Math.round(Number(rawAmount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 0) {
    return { success: false, message: "Invalid reserve amount" };
  }

  let reserve = await Reserve.findOne();
  if (!reserve) {
    reserve = await Reserve.create({ balance: 0, type: "system-reserve" });
  }

  const prev = reserve.balance;
  if (mode === "set") {
    reserve.balance = amount;
  } else if (mode === "add") {
    reserve.balance = Math.round((reserve.balance + amount) * 100) / 100;
  } else if (mode === "deduct") {
    reserve.balance = Math.max(
      0,
      Math.round((reserve.balance - amount) * 100) / 100
    );
  }

  await reserve.save();
  await logAdminAction(
    admin,
    "reserve_adjusted",
    "reserve",
    reserve._id.toString(),
    `${mode.toUpperCase()} SLE ${amount} (${prev} -> ${reserve.balance})`
  );

  return {
    success: true,
    balance: reserve.balance,
    message: "System reserve updated",
  };
}

export async function getAdminUsers(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: "all" | "active" | "banned" | "admin";
  sortBy?: "createdAt" | "balance" | "email" | "username";
  sortDir?: "asc" | "desc";
}) {
  await requireAdmin();
  await mongooseConnect();

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = {};

  if (params.status === "banned") {
    filter.isBanned = true;
  } else if (params.status === "active") {
    filter.isBanned = { $ne: true };
  } else if (params.status === "admin") {
    filter.isAdmin = true;
  }

  if (params.search?.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [
      { email: regex },
      { username: regex },
      { firstName: regex },
      { lastName: regex },
      { clerkId: regex },
    ];
  }

  const allowedSorts = new Set(["createdAt", "balance", "email", "username"]);
  const sortField = allowedSorts.has(params.sortBy || "")
    ? params.sortBy!
    : "createdAt";
  const sortOrder = params.sortDir === "asc" ? 1 : -1;

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ [sortField]: sortOrder, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      items: users,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}

export async function adminToggleUserBan(
  userId: string,
  isBanned: boolean,
  banReason: string = ""
) {
  const admin = await requireAdmin();
  await mongooseConnect();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { success: false, message: "Invalid user ID" };
  }

  const updated: any = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        isBanned,
        banReason: isBanned ? banReason.trim() || "Suspended by administrator" : "",
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    return { success: false, message: "User not found" };
  }

  await logAdminAction(
    admin,
    isBanned ? "user_banned" : "user_unbanned",
    "user",
    userId,
    `${updated.email}${isBanned && banReason ? ` — ${banReason}` : ""}`
  );

  return {
    success: true,
    message: isBanned ? "User suspended" : "User unsuspended",
  };
}

export async function adminToggleUserAdmin(userId: string, isAdmin: boolean) {
  const admin = await requireAdmin();
  await mongooseConnect();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { success: false, message: "Invalid user ID" };
  }

  const updated: any = await User.findByIdAndUpdate(
    userId,
    { $set: { isAdmin } },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    return { success: false, message: "User not found" };
  }

  await logAdminAction(
    admin,
    isAdmin ? "admin_granted" : "admin_revoked",
    "user",
    userId,
    `${updated.email}`
  );

  // Sync role to Clerk user's publicMetadata
  if (updated.clerkId) {
    try {
      const client = await clerkClient();
      const clerkUser = await client.users.getUser(updated.clerkId);
      await client.users.updateUserMetadata(updated.clerkId, {
        publicMetadata: {
          ...(clerkUser.publicMetadata || {}),
          role: isAdmin ? "admin" : "user",
        },
      });
    } catch (err) {
      console.error("Failed to sync Clerk publicMetadata role:", err);
      return {
        success: true,
        message: isAdmin
          ? "DB admin granted (Clerk metadata sync failed — check CLERK_SECRET_KEY)"
          : "DB admin revoked (Clerk metadata sync failed)",
      };
    }
  }

  return {
    success: true,
    message: isAdmin
      ? "Admin role granted & synced to Clerk publicMetadata"
      : "Admin role revoked & synced to Clerk publicMetadata",
  };
}

export async function adminPromoteByEmail(emailInput: string) {
  await requireAdmin();
  await mongooseConnect();

  const email = (emailInput || "").trim().toLowerCase();
  if (!email) {
    return { success: false, message: "Email address is required" };
  }

  const user: any = await User.findOne({
    email: new RegExp(`^${escapeRegex(email)}$`, "i"),
  });

  if (!user) {
    return {
      success: false,
      message: `No user found in database with email "${email}"`,
    };
  }

  return adminToggleUserAdmin(user._id.toString(), true);
}

export async function getAdminTransactions(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: "all" | "recharge" | "withdraw";
  status?:
    | "all"
    | "awaiting_approval"
    | "pending"
    | "processing"
    | "completed"
    | "failed"
    | "rejected"
    | "expired"
    | "cancelled";
  sortBy?: "createdAt" | "amount";
  sortDir?: "asc" | "desc";
}) {
  await requireAdmin();
  await mongooseConnect();

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = {};

  if (params.type && params.type !== "all") {
    filter.type = params.type;
  }
  if (params.status && params.status !== "all") {
    filter.status = params.status;
  }

  if (params.search?.trim()) {
    const q = params.search.trim();
    const regex = new RegExp(escapeRegex(q), "i");
    const matchingUsers = await User.find({
      $or: [{ email: regex }, { username: regex }, { clerkId: regex }],
    })
      .select("_id")
      .lean();
    const userIds = matchingUsers.map((u: any) => u._id);

    const orClauses: any[] = [
      { externalId: regex },
      { mobile: regex },
      { transactionReference: regex },
      { failureReason: regex },
    ];
    if (userIds.length > 0) {
      orClauses.push({ userId: { $in: userIds } });
    }
    if (mongoose.Types.ObjectId.isValid(q)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(q) });
    }
    filter.$or = orClauses;
  }

  const sortField = params.sortBy === "amount" ? "amount" : "createdAt";
  const sortOrder = params.sortDir === "asc" ? 1 : -1;

  const [total, txs] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter)
      .sort({ [sortField]: sortOrder, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  const userIds = Array.from(
    new Set(txs.map((t: any) => t.userId?.toString()).filter(Boolean))
  );
  const users = await User.find({ _id: { $in: userIds } })
    .select("email username firstName lastName")
    .lean();
  const userMap = new Map(users.map((u: any) => [u._id.toString(), u]));

  const items = txs.map((t: any) => {
    const u: any = userMap.get(t.userId?.toString());
    return {
      ...t,
      userEmail: u?.email || "Unknown",
      userName:
        [u?.firstName, u?.lastName].filter(Boolean).join(" ") ||
        u?.username ||
        u?.email ||
        "Unknown",
    };
  });

  return JSON.parse(
    JSON.stringify({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}

export async function getAdminGames(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  color?: "all" | "red" | "green" | "red,violet" | "green,violet";
  sortBy?: "createdAt" | "unit";
  sortDir?: "asc" | "desc";
}) {
  await requireAdmin();
  await mongooseConnect();

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = {};

  if (params.color && params.color !== "all") {
    filter.color = params.color;
  }
  if (params.search?.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [{ period: regex }, { sn: regex }];
  }

  const sortField = params.sortBy === "unit" ? "unit" : "createdAt";
  const sortOrder = params.sortDir === "asc" ? 1 : -1;

  const [total, games] = await Promise.all([
    Game.countDocuments(filter),
    Game.find(filter)
      .sort({ [sortField]: sortOrder, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  const gameIds = games.map((g: any) => g._id);
  const betAgg = await Bet.aggregate([
    { $match: { gameId: { $in: gameIds } } },
    {
      $group: {
        _id: "$gameId",
        betCount: { $sum: 1 },
        totalStake: { $sum: "$initAmount" },
        winCount: { $sum: { $cond: ["$isWin", 1, 0] } },
      },
    },
  ]);
  const aggMap = new Map(betAgg.map((b: any) => [b._id.toString(), b]));

  const items = games.map((g: any) => {
    const stat: any = aggMap.get(g._id.toString());
    return {
      ...g,
      betCount: stat?.betCount || 0,
      totalStake: Math.round(((stat?.totalStake || 0) as number) * 100) / 100,
      winCount: stat?.winCount || 0,
    };
  });

  return JSON.parse(
    JSON.stringify({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}

export async function getAdminBets(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  outcome?: "all" | "win" | "loss" | "pending";
  betType?: "all" | "color" | "number";
  sortBy?: "createdAt" | "initAmount";
  sortDir?: "asc" | "desc";
}) {
  await requireAdmin();
  await mongooseConnect();

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = {};

  if (params.outcome === "win") {
    filter.isSelectable = true;
    filter.isWin = true;
  } else if (params.outcome === "loss") {
    filter.isSelectable = true;
    filter.isWin = false;
  } else if (params.outcome === "pending") {
    filter.isSelectable = false;
  }

  if (params.betType === "color") {
    filter.isColor = true;
  } else if (params.betType === "number") {
    filter.isColor = false;
  }

  if (params.search?.trim()) {
    const q = params.search.trim();
    const regex = new RegExp(escapeRegex(q), "i");
    const matchingUsers = await User.find({
      $or: [{ email: regex }, { username: regex }, { clerkId: regex }],
    })
      .select("clerkId")
      .lean();
    const clerkIds = matchingUsers.map((u: any) => u.clerkId);

    const orClauses: any[] = [{ selected: regex }, { userId: regex }];
    if (clerkIds.length > 0) {
      orClauses.push({ userId: { $in: clerkIds } });
    }
    filter.$or = orClauses;
  }

  const sortField = params.sortBy === "initAmount" ? "initAmount" : "createdAt";
  const sortOrder = params.sortDir === "asc" ? 1 : -1;

  const [total, bets] = await Promise.all([
    Bet.countDocuments(filter),
    Bet.find(filter)
      .sort({ [sortField]: sortOrder, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  const clerkIds = Array.from(new Set(bets.map((b: any) => b.userId).filter(Boolean)));
  const users = await User.find({ clerkId: { $in: clerkIds } })
    .select("clerkId email username")
    .lean();
  const userMap = new Map(users.map((u: any) => [u.clerkId, u]));

  const items = bets.map((b: any) => {
    const u: any = userMap.get(b.userId);
    return {
      ...b,
      userEmail: u?.email || b.userId,
    };
  });

  return JSON.parse(
    JSON.stringify({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}

export interface FraudAlertItem {
  userId: string;
  clerkId: string;
  email: string;
  username: string;
  balance: number;
  isBanned: boolean;
  riskScore: number;
  severity: "high" | "medium" | "low";
  flags: string[];
  totalBets: number;
  winRate: number;
  totalRecharged: number;
  totalWithdrawn: number;
  failedWithdrawals: number;
  sharedMobiles: string[];
}

export async function getAdminFraudAnalysis(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  severity?: "all" | "high" | "medium" | "low";
  sortBy?: "riskScore" | "totalWithdrawn" | "winRate" | "failedWithdrawals" | "balance";
  sortDir?: "asc" | "desc";
}) {
  await requireAdmin();
  await mongooseConnect();

  const { page, pageSize } = safePagination(params.page, params.pageSize);

  const [users, betStats, txStats, mobileSharing] = await Promise.all([
    User.find().select("_id clerkId email username balance isBanned").lean(),
    Bet.aggregate([
      {
        $group: {
          _id: "$userId",
          totalBets: { $sum: 1 },
          settledBets: { $sum: { $cond: ["$isSelectable", 1, 0] } },
          wins: {
            $sum: {
              $cond: [{ $and: ["$isSelectable", "$isWin"] }, 1, 0],
            },
          },
          totalStaked: { $sum: "$initAmount" },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $group: {
          _id: "$userId",
          totalRecharged: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "recharge"] },
                    { $eq: ["$status", "completed"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          totalWithdrawn: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "withdraw"] },
                    { $in: ["$status", ["completed", "pending", "processing"]] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          failedWithdrawals: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "withdraw"] },
                    { $eq: ["$status", "failed"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          mobiles: {
            $addToSet: {
              $cond: [
                { $and: [{ $eq: ["$type", "withdraw"] }, { $ne: ["$mobile", ""] }] },
                "$mobile",
                "$$REMOVE",
              ],
            },
          },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { type: "withdraw", mobile: { $nin: ["", null] } } },
      {
        $group: {
          _id: "$mobile",
          users: { $addToSet: "$userId" },
        },
      },
      { $match: { "users.1": { $exists: true } } },
    ]),
  ]);

  const betMap = new Map(betStats.map((b: any) => [b._id, b]));
  const txMap = new Map(txStats.map((t: any) => [t._id?.toString(), t]));
  const sharedMobileSet = new Set(mobileSharing.map((m: any) => m._id));

  let alerts: FraudAlertItem[] = users.map((u: any) => {
    const uid = u._id.toString();
    const b: any = betMap.get(u.clerkId) || {
      totalBets: 0,
      settledBets: 0,
      wins: 0,
      totalStaked: 0,
    };
    const t: any = txMap.get(uid) || {
      totalRecharged: 0,
      totalWithdrawn: 0,
      failedWithdrawals: 0,
      mobiles: [],
    };

    const winRate =
      b.settledBets > 0 ? Math.round((b.wins / b.settledBets) * 100) : 0;
    const sharedMobiles = (t.mobiles || []).filter((m: string) =>
      sharedMobileSet.has(m)
    );

    let riskScore = 0;
    const flags: string[] = [];

    if (b.settledBets >= 5 && winRate >= 75) {
      riskScore += 35;
      flags.push(`Unusually high win rate (${winRate}% over ${b.settledBets} bets)`);
    }

    if (
      t.totalRecharged >= 50 &&
      t.totalWithdrawn >= t.totalRecharged * 0.8 &&
      b.totalStaked < t.totalRecharged * 0.2
    ) {
      riskScore += 35;
      flags.push("Rapid cashout with minimal gameplay");
    }

    if (t.failedWithdrawals >= 3) {
      riskScore += 25;
      flags.push(`${t.failedWithdrawals} failed withdrawal attempts`);
    }

    if (sharedMobiles.length > 0) {
      riskScore += 40;
      flags.push(`Shared payout mobile (${sharedMobiles.join(", ")})`);
    }

    if (t.totalWithdrawn >= 2000 || (u.balance || 0) >= 5000) {
      riskScore += 15;
      flags.push("High-value account activity");
    }

    riskScore = Math.min(100, riskScore);
    const severity: "high" | "medium" | "low" =
      riskScore >= 70 ? "high" : riskScore >= 40 ? "medium" : "low";

    return {
      userId: uid,
      clerkId: u.clerkId,
      email: u.email || "",
      username: u.username || "",
      balance: Math.round((u.balance || 0) * 100) / 100,
      isBanned: Boolean(u.isBanned),
      riskScore,
      severity,
      flags,
      totalBets: b.totalBets || 0,
      winRate,
      totalRecharged: Math.round((t.totalRecharged || 0) * 100) / 100,
      totalWithdrawn: Math.round((t.totalWithdrawn || 0) * 100) / 100,
      failedWithdrawals: t.failedWithdrawals || 0,
      sharedMobiles,
    };
  });

  const summary = {
    high: alerts.filter((a) => a.severity === "high").length,
    medium: alerts.filter((a) => a.severity === "medium").length,
    low: alerts.filter((a) => a.severity === "low").length,
    sharedMobileCount: sharedMobileSet.size,
  };

  // Filter
  if (params.severity && params.severity !== "all") {
    alerts = alerts.filter((a) => a.severity === params.severity);
  }
  if (params.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    alerts = alerts.filter(
      (a) =>
        a.email.toLowerCase().includes(q) ||
        a.username.toLowerCase().includes(q) ||
        a.clerkId.toLowerCase().includes(q) ||
        a.flags.some((f) => f.toLowerCase().includes(q)) ||
        a.sharedMobiles.some((m) => m.includes(q))
    );
  }

  // Sort
  const sortField = params.sortBy || "riskScore";
  const dir = params.sortDir === "asc" ? 1 : -1;
  alerts.sort((a, b) => {
    const diff = (a[sortField] as number) - (b[sortField] as number);
    return diff !== 0 ? diff * dir : b.riskScore - a.riskScore;
  });

  const total = alerts.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const paged = alerts.slice((page - 1) * pageSize, page * pageSize);

  return {
    items: paged,
    summary,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function getAdminUserDetail(userId: string) {
  await requireAdmin();
  await mongooseConnect();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return null;
  }

  const user: any = await User.findById(userId).lean();
  if (!user) {
    return null;
  }

  const [betStats, txStats, sharedMobilesAgg] = await Promise.all([
    Bet.aggregate([
      { $match: { userId: user.clerkId } },
      {
        $group: {
          _id: null,
          totalPlayed: { $sum: 1 },
          settledBets: { $sum: { $cond: ["$isSelectable", 1, 0] } },
          totalWins: {
            $sum: {
              $cond: [{ $and: ["$isSelectable", "$isWin"] }, 1, 0],
            },
          },
          totalLosses: {
            $sum: {
              $cond: [
                { $and: ["$isSelectable", { $eq: ["$isWin", false] }] },
                1,
                0,
              ],
            },
          },
          totalPending: {
            $sum: { $cond: [{ $eq: ["$isSelectable", false] }, 1, 0] },
          },
          totalStaked: { $sum: { $ifNull: ["$initAmount", 0] } },
          totalFees: { $sum: { $ifNull: ["$fee", 0] } },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { userId: user._id } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalRecharged: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "recharge"] },
                    { $eq: ["$status", "completed"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          rechargeCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "recharge"] },
                    { $eq: ["$status", "completed"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          totalWithdrawn: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "withdraw"] },
                    { $in: ["$status", ["completed", "pending", "processing"]] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          withdrawCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "withdraw"] },
                    { $eq: ["$status", "completed"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          failedWithdrawals: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "withdraw"] },
                    { $eq: ["$status", "failed"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          withdrawMobiles: {
            $addToSet: {
              $cond: [
                { $and: [{ $eq: ["$type", "withdraw"] }, { $ne: ["$mobile", ""] }] },
                "$mobile",
                "$$REMOVE",
              ],
            },
          },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { type: "withdraw", mobile: { $nin: ["", null] } } },
      { $group: { _id: "$mobile", users: { $addToSet: "$userId" } } },
      { $match: { "users.1": { $exists: true } } },
    ]),
  ]);

  const b: any = betStats?.[0] || {
    totalPlayed: 0,
    settledBets: 0,
    totalWins: 0,
    totalLosses: 0,
    totalPending: 0,
    totalStaked: 0,
    totalFees: 0,
  };
  const t: any = txStats?.[0] || {
    totalTransactions: 0,
    totalRecharged: 0,
    rechargeCount: 0,
    totalWithdrawn: 0,
    withdrawCount: 0,
    failedWithdrawals: 0,
    withdrawMobiles: [],
  };

  const sharedSet = new Set(sharedMobilesAgg.map((m: any) => m._id));
  const sharedMobiles = (t.withdrawMobiles || []).filter((m: string) =>
    sharedSet.has(m)
  );
  const winRate =
    b.settledBets > 0 ? Math.round((b.totalWins / b.settledBets) * 100) : 0;

  let riskScore = 0;
  const flags: string[] = [];
  if (b.settledBets >= 5 && winRate >= 75) {
    riskScore += 35;
    flags.push(`Unusually high win rate (${winRate}% over ${b.settledBets} bets)`);
  }
  if (
    t.totalRecharged >= 50 &&
    t.totalWithdrawn >= t.totalRecharged * 0.8 &&
    b.totalStaked < t.totalRecharged * 0.2
  ) {
    riskScore += 35;
    flags.push("Rapid cashout with minimal gameplay");
  }
  if (t.failedWithdrawals >= 3) {
    riskScore += 25;
    flags.push(`${t.failedWithdrawals} failed withdrawal attempts`);
  }
  if (sharedMobiles.length > 0) {
    riskScore += 40;
    flags.push(`Shared payout mobile (${sharedMobiles.join(", ")})`);
  }
  if (t.totalWithdrawn >= 2000 || (user.balance || 0) >= 5000) {
    riskScore += 15;
    flags.push("High-value account activity");
  }
  riskScore = Math.min(100, riskScore);
  const severity: "high" | "medium" | "low" =
    riskScore >= 70 ? "high" : riskScore >= 40 ? "medium" : "low";

  return JSON.parse(
    JSON.stringify({
      user,
      gameStats: {
        totalPlayed: b.totalPlayed || 0,
        totalWins: b.totalWins || 0,
        totalLosses: b.totalLosses || 0,
        totalPending: b.totalPending || 0,
        winRate,
        totalStaked: Math.round((b.totalStaked || 0) * 100) / 100,
        totalFees: Math.round((b.totalFees || 0) * 100) / 100,
      },
      txStats: {
        totalTransactions: t.totalTransactions || 0,
        totalRecharged: Math.round((t.totalRecharged || 0) * 100) / 100,
        rechargeCount: t.rechargeCount || 0,
        totalWithdrawn: Math.round((t.totalWithdrawn || 0) * 100) / 100,
        withdrawCount: t.withdrawCount || 0,
        failedWithdrawals: t.failedWithdrawals || 0,
        netDeposit:
          Math.round(((t.totalRecharged || 0) - (t.totalWithdrawn || 0)) * 100) /
          100,
      },
      fraud: {
        riskScore,
        severity,
        flags,
        sharedMobiles,
      },
    })
  );
}

export async function getAdminUserTransactions(
  userId: string,
  params: {
    page?: number;
    pageSize?: number;
    search?: string;
    type?: "all" | "recharge" | "withdraw";
    status?:
      | "all"
      | "pending"
      | "processing"
      | "completed"
      | "failed"
      | "expired"
      | "cancelled";
    sortBy?: "createdAt" | "amount";
    sortDir?: "asc" | "desc";
  }
) {
  await requireAdmin();
  await mongooseConnect();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 };
  }

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = {
    userId: new mongoose.Types.ObjectId(userId),
  };

  if (params.type && params.type !== "all") {
    filter.type = params.type;
  }
  if (params.status && params.status !== "all") {
    filter.status = params.status;
  }
  if (params.search?.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [
      { externalId: regex },
      { mobile: regex },
      { transactionReference: regex },
      { failureReason: regex },
    ];
  }

  const sortField = params.sortBy === "amount" ? "amount" : "createdAt";
  const sortOrder = params.sortDir === "asc" ? 1 : -1;

  const [total, items] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter)
      .sort({ [sortField]: sortOrder, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}

export async function getAdminUserBets(
  clerkId: string,
  params: {
    page?: number;
    pageSize?: number;
    search?: string;
    outcome?: "all" | "win" | "loss" | "pending";
    betType?: "all" | "color" | "number";
    sortBy?: "createdAt" | "initAmount";
    sortDir?: "asc" | "desc";
  }
) {
  await requireAdmin();
  await mongooseConnect();

  if (!clerkId) {
    return { items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 };
  }

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = { userId: clerkId };

  if (params.outcome === "win") {
    filter.isSelectable = true;
    filter.isWin = true;
  } else if (params.outcome === "loss") {
    filter.isSelectable = true;
    filter.isWin = false;
  } else if (params.outcome === "pending") {
    filter.isSelectable = false;
  }

  if (params.betType === "color") {
    filter.isColor = true;
  } else if (params.betType === "number") {
    filter.isColor = false;
  }

  if (params.search?.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.selected = regex;
  }

  const sortField = params.sortBy === "initAmount" ? "initAmount" : "createdAt";
  const sortOrder = params.sortDir === "asc" ? 1 : -1;

  const [total, items] = await Promise.all([
    Bet.countDocuments(filter),
    Bet.find(filter)
      .sort({ [sortField]: sortOrder, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}

export async function adminApproveWithdrawal(txId: string) {
  const admin = await requireAdmin();
  await mongooseConnect();

  if (!mongoose.Types.ObjectId.isValid(txId)) {
    return { success: false, message: "Invalid transaction ID" };
  }

  // Atomically claim the awaiting_approval transaction so it cannot be approved twice
  const tx: any = await Transaction.findOneAndUpdate(
    {
      _id: txId,
      type: "withdraw",
      status: "awaiting_approval",
    },
    { $set: { status: "pending" } },
    { returnDocument: "after" }
  );

  if (!tx) {
    return {
      success: false,
      message: "Withdrawal is not awaiting approval or was already processed",
    };
  }

  try {
    const dbUser: any = await User.findById(tx.userId).lean();
    const netAmount =
      typeof tx.netAmount === "number" && tx.netAmount > 0
        ? tx.netAmount
        : Math.max(0, Math.round((tx.amount - (tx.fee || 0)) * 100) / 100);

    const monimePayload: Record<string, unknown> = {
      amount: {
        currency: "SLE",
        value: Math.round(netAmount * 100),
      },
      destination: {
        type: "momo",
        providerId: tx.provider || "m17",
        phoneNumber: toE164SierraLeone(tx.mobile),
      },
      metadata: {
        amount: tx.amount.toString(),
        fee: (tx.fee || 0).toString(),
        netAmount: netAmount.toString(),
        userId: dbUser?.clerkId || "",
        mobile: tx.mobile || "",
        provider: tx.provider || "",
        transactionId: tx._id.toString(),
        approvedBy: admin.email || "",
      },
    };

    if (process.env.MONIME_FINANCIAL_ACCOUNT_ID) {
      monimePayload.source = {
        financialAccountId: process.env.MONIME_FINANCIAL_ACCOUNT_ID,
      };
    }

    const data = await monimeFetch<MonimePayout>("/payouts", {
      method: "POST",
      body: monimePayload,
      idempotencyKey: crypto.randomUUID(),
      keyType: "payout",
    });

    const payout = data.result;
    if (!payout?.id) {
      throw new Error("Invalid payout response from Monime");
    }

    await Transaction.updateOne(
      { _id: tx._id },
      {
        $set: {
          externalId: payout.id,
          status: payout.status || "pending",
        },
      }
    );

    await logAdminAction(
      admin,
      "withdrawal_approved",
      "transaction",
      tx._id.toString(),
      `Approved SLE ${tx.amount} (net SLE ${netAmount}) to +232${tx.mobile} (${payout.id})`
    );

    return {
      success: true,
      message: `Approved & sent to Monime (${payout.id})`,
    };
  } catch (error: any) {
    // Refund user if Monime rejects synchronously
    await User.updateOne({ _id: tx.userId }, { $inc: { balance: tx.amount } });
    await Transaction.updateOne(
      { _id: tx._id },
      {
        $set: {
          status: "failed",
          refunded: true,
          failureReason: error?.message || "Monime payout failed on approval",
        },
      }
    );
    return {
      success: false,
      message: `Monime error (user refunded): ${error?.message || "Failed"}`,
    };
  }
}

export async function adminRejectWithdrawal(txId: string, reason: string = "") {
  const admin = await requireAdmin();
  await mongooseConnect();

  if (!mongoose.Types.ObjectId.isValid(txId)) {
    return { success: false, message: "Invalid transaction ID" };
  }

  const tx: any = await Transaction.findOneAndUpdate(
    {
      _id: txId,
      type: "withdraw",
      status: "awaiting_approval",
      refunded: { $ne: true },
    },
    {
      $set: {
        status: "rejected",
        refunded: true,
        failureReason: reason.trim() || "Rejected by administrator",
      },
    },
    { returnDocument: "after" }
  );

  if (!tx) {
    return {
      success: false,
      message: "Withdrawal is not awaiting approval or was already processed",
    };
  }

  await User.updateOne({ _id: tx.userId }, { $inc: { balance: tx.amount } });

  await logAdminAction(
    admin,
    "withdrawal_rejected",
    "transaction",
    tx._id.toString(),
    `Rejected & refunded SLE ${tx.amount} — ${reason || "No reason"}`
  );

  return {
    success: true,
    message: `Withdrawal rejected and SLE ${tx.amount} refunded to user`,
  };
}

export async function getAdminAuditLogs(params: {
  page?: number;
  pageSize?: number;
  search?: string;
}) {
  await requireAdmin();
  await mongooseConnect();

  const { page, pageSize } = safePagination(params.page, params.pageSize);
  const filter: Record<string, any> = {};

  if (params.search?.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [
      { adminEmail: regex },
      { action: regex },
      { details: regex },
      { targetId: regex },
    ];
  }

  const [total, items] = await Promise.all([
    AdminAuditLog.countDocuments(filter),
    AdminAuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  );
}
