"use server";

import mongoose from "mongoose";
import { connect } from "@/lib/db";
import { mongooseConnect } from "@/lib/mongoose";
import { ensureDbUser } from "@/lib/ensureUser";
import Bet from "@/model/bet";
import User from "@/model/user";
import Transaction from "@/model/transaction";
import { getPlatformSettings } from "@/model/settings";
import { currentUser } from "@clerk/nextjs/server";

export async function createUser(user: any) {
  try {
    await connect();
    const newUser = await User.create(user);
    return JSON.parse(JSON.stringify(newUser));
  } catch (error) {
    console.log(error);
  }
}

export async function getUserDetail() {
  try {
    await mongooseConnect();
    const user = await currentUser();
    if (!user) return null;

    const userData = await ensureDbUser(user);
    return JSON.parse(JSON.stringify(userData));
  } catch (error) {
    console.error("Error fetching user detail:", error);
    return null;
  }
}

export async function getUserGameStats() {
  try {
    await mongooseConnect();
    const user = await currentUser();
    if (!user) {
      return {
        totalPlayed: 0,
        totalWins: 0,
        totalLosses: 0,
        totalPending: 0,
        totalStaked: 0,
        winRate: 0,
      };
    }

    const userData = await ensureDbUser(user);
    if (!userData) {
      return {
        totalPlayed: 0,
        totalWins: 0,
        totalLosses: 0,
        totalPending: 0,
        totalStaked: 0,
        winRate: 0,
      };
    }

    const [totalPlayed, totalWins, totalLosses, totalPending, stakeAgg] =
      await Promise.all([
        Bet.countDocuments({ userId: userData.clerkId }),
        Bet.countDocuments({
          userId: userData.clerkId,
          isSelectable: true,
          isWin: true,
        }),
        Bet.countDocuments({
          userId: userData.clerkId,
          isSelectable: true,
          isWin: false,
        }),
        Bet.countDocuments({
          userId: userData.clerkId,
          isSelectable: false,
        }),
        Bet.aggregate([
          { $match: { userId: userData.clerkId } },
          { $group: { _id: null, total: { $sum: "$initAmount" } } },
        ]),
      ]);

    const settled = totalWins + totalLosses;
    const winRate = settled > 0 ? Math.round((totalWins / settled) * 100) : 0;
    const totalStaked = Math.round(((stakeAgg?.[0]?.total || 0) as number) * 100) / 100;

    return {
      totalPlayed,
      totalWins,
      totalLosses,
      totalPending,
      totalStaked,
      winRate,
    };
  } catch (error) {
    console.error("Error fetching user game stats:", error);
    return {
      totalPlayed: 0,
      totalWins: 0,
      totalLosses: 0,
      totalPending: 0,
      totalStaked: 0,
      winRate: 0,
    };
  }
}

export async function getBetHistory(
  page: number = 1,
  pageSize: number = 10,
  includePending: boolean = false
) {
  try {
    await mongooseConnect();

    const user = await currentUser();
    if (!user) {
      return { bets: [], currentPage: page, totalPages: 1, totalBets: 0 };
    }

    const userData = await ensureDbUser(user);
    if (!userData) {
      return { bets: [], currentPage: page, totalPages: 1, totalBets: 0 };
    }

    const filter: Record<string, unknown> = { userId: userData.clerkId };
    if (!includePending) {
      filter.isSelectable = true;
    }

    const totalBets = await Bet.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalBets / pageSize));

    const bets = await Bet.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const betData = {
      bets,
      currentPage: page,
      totalPages,
      totalBets,
    };

    return JSON.parse(JSON.stringify(betData));
  } catch (error) {
    console.error("Error fetching bet history:", error);
    return { bets: [], currentPage: page, totalPages: 1, totalBets: 0 };
  }
}

export async function getTransactionHistory(
  page: number = 1,
  pageSize: number = 10
) {
  try {
    await mongooseConnect();

    const user = await currentUser();
    if (!user) {
      return {
        transactions: [],
        currentPage: page,
        totalPages: 1,
        totalTransactions: 0,
      };
    }

    const userData = await ensureDbUser(user);
    if (!userData) {
      return {
        transactions: [],
        currentPage: page,
        totalPages: 1,
        totalTransactions: 0,
      };
    }

    const totalTransactions = await Transaction.countDocuments({
      userId: userData._id,
    });

    const totalPages = Math.max(1, Math.ceil(totalTransactions / pageSize));

    const transactions = await Transaction.find({
      userId: userData._id,
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const result = {
      transactions,
      currentPage: page,
      totalPages,
      totalTransactions,
    };

    return JSON.parse(JSON.stringify(result));
  } catch (error) {
    console.error("Error fetching transaction history:", error);
    return {
      transactions: [],
      currentPage: page,
      totalPages: 1,
      totalTransactions: 0,
    };
  }
}

export async function getPublicFeeSettings() {
  try {
    return await getPlatformSettings();
  } catch (error) {
    console.error("Error fetching fee settings:", error);
    return { betFeePercent: 10, payinFeePercent: 1.5, payoutFeePercent: 2 };
  }
}

export async function getTransactionById(id: string) {
  try {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    await mongooseConnect();

    const user = await currentUser();
    if (!user) {
      return null;
    }

    const userData = await ensureDbUser(user);
    if (!userData) {
      return null;
    }

    const transaction = await Transaction.findOne({
      _id: id,
      userId: userData._id,
    }).lean();

    if (!transaction) {
      return null;
    }

    return JSON.parse(JSON.stringify(transaction));
  } catch (error) {
    console.error("Error fetching transaction by id:", error);
    return null;
  }
}
