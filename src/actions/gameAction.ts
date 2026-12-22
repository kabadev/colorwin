"use server";

import { mongooseConnect } from "@/lib/mongoose";
import Bet from "@/model/bet";
import Game from "@/model/game";
import Reserve from "@/model/Reserve";
import User from "@/model/user";
import { getPlatformSettings } from "@/model/settings";
import { currentUser } from "@clerk/nextjs/server";

const ALLOWED_COLORS = new Set(["red", "green", "violet"]);
const ALLOWED_UNITS = new Set(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
const MIN_BET_AMOUNT = 1;
const MAX_BET_AMOUNT = 100000;

export async function getGameHistory(page: number = 1, pageSize: number = 10) {
  try {
    await mongooseConnect();

    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safePageSize = Math.min(50, Math.max(1, Math.floor(Number(pageSize) || 10)));

    const totalGames = await Game.countDocuments();
    const totalPages = Math.max(1, Math.ceil(Math.max(0, totalGames - 1) / safePageSize));
    const games = await Game.find()
      .sort({ createdAt: -1 })
      .skip(1 + (safePage - 1) * safePageSize)
      .limit(safePageSize)
      .lean();
    const gameData = {
      games,
      currentPage: safePage,
      totalPages,
      totalGames: Math.max(0, totalGames - 1),
    };
    return JSON.parse(JSON.stringify(gameData));
  } catch (error) {
    console.log(error);
  }
}

export async function getNewGame() {
  await mongooseConnect();

  const newGame: any = await Game.findOne().sort({ date: -1 }).lean();
  if (!newGame) return null;

  // SECURITY: Never expose `color`, `unit`, OR `sn` (whose last digit is `unit`) before round end
  const newgameData = JSON.parse(
    JSON.stringify({
      _id: newGame._id,
      color: null,
      unit: null,
      date: newGame.date,
      period: newGame.period,
      endTime: newGame.endTime,
      sn: null,
      startTime: newGame.startTime,
    }),
  );
  return newgameData;
}

export async function getGameResult() {
  try {
    await mongooseConnect();
    const lastGame = await Game.findOne().sort({ createdAt: -1 }).skip(1).lean();
    return JSON.parse(JSON.stringify(lastGame));
  } catch (error) {
    console.log(error);
  }
}

function payoutForDigit(
  bet: { isColor: boolean; selected: string; amount: number },
  digit: number,
): number {
  const sel = (bet.selected || "").toLowerCase();
  if (bet.isColor) {
    if (sel === "violet") {
      return digit === 0 || digit === 5 ? bet.amount * 4.5 : 0;
    }
    if (sel === "red") {
      if (digit === 1 || digit === 3 || digit === 7 || digit === 9) {
        return bet.amount * 2;
      }
      return digit === 5 ? bet.amount * 1.5 : 0;
    }
    if (sel === "green") {
      if (digit === 2 || digit === 4 || digit === 6 || digit === 8) {
        return bet.amount * 2;
      }
      return digit === 0 ? bet.amount * 1.5 : 0;
    }
    return 0;
  }
  return parseInt(sel, 10) === digit ? bet.amount * 10 : 0;
}

export async function addContract(contractData: {
  gameId: string;
  isColor: boolean;
  selected: string;
  amount: number;
}) {
  let deductedClerkId: string | null = null;
  let deductedInitAmount = 0;
  let creditedReserveId: string | null = null;
  let creditedFee = 0;

  try {
    await mongooseConnect();

    const currentUserData = await currentUser();
    if (!currentUserData?.id) {
      return { success: false, message: "Unauthorized" };
    }

    const { gameId, isColor, selected, amount } = contractData || ({} as any);

    if (!gameId || typeof isColor !== "boolean" || typeof selected !== "string") {
      return { success: false, message: "Missing or invalid required fields" };
    }

    const settings = await getPlatformSettings();
    const maxAllowedBet = Math.min(MAX_BET_AMOUNT, settings.maxBetAmount || 500);

    // Strict amount validation (prevents NaN, Infinity, negative, or oversized bets)
    const numericAmount = Number(amount);
    if (
      !Number.isFinite(numericAmount) ||
      isNaN(numericAmount) ||
      numericAmount < MIN_BET_AMOUNT ||
      numericAmount > maxAllowedBet
    ) {
      return {
        success: false,
        message: `Bet amount must be between ${MIN_BET_AMOUNT} and ${maxAllowedBet} SLE`,
      };
    }

    const normalizedSelected = selected.trim().toLowerCase();
    if (isColor) {
      if (!ALLOWED_COLORS.has(normalizedSelected)) {
        return { success: false, message: "Invalid color selection" };
      }
    } else {
      if (!ALLOWED_UNITS.has(normalizedSelected)) {
        return { success: false, message: "Invalid number selection" };
      }
    }

    // Verify the game exists and is the current active round
    const latestGame: any = await Game.findOne().sort({ date: -1 }).lean();
    if (!latestGame || latestGame._id.toString() !== gameId.toString()) {
      return { success: false, message: "Game round is no longer active" };
    }

    const timeLeft = Math.max(
      0,
      Math.floor((new Date(latestGame.endTime).getTime() - Date.now()) / 1000),
    );
    if (timeLeft < 30) {
      return { success: false, message: "Contract time has ended" };
    }

    // Fast pre-check for existing bet (DB unique index enforces atomicity)
    const betExist = await Bet.findOne({
      gameId,
      userId: currentUserData.id,
    }).lean();
    if (betExist) {
      return {
        success: false,
        message:
          "You are not allowed to place multiple contracts for a single game",
      };
    }

    const initAmount = Math.round(numericAmount * 100) / 100;
    const fee =
      Math.round(initAmount * (settings.betFeePercent / 100) * 100) / 100;
    const netAmount = Math.round((initAmount - fee) * 100) / 100;

    // Compute worst-case combined payout exposure across ALL bets in this round (digits 0-9)
    const existingRoundBets: any[] = await Bet.find({ gameId })
      .select("isColor selected amount")
      .lean();

    const candidateBet = {
      isColor,
      selected: normalizedSelected,
      amount: netAmount,
    };

    let worstCaseExposure = 0;
    for (let digit = 0; digit <= 9; digit++) {
      let digitPayout = payoutForDigit(candidateBet, digit);
      for (const b of existingRoundBets) {
        digitPayout += payoutForDigit(b, digit);
      }
      if (digitPayout > worstCaseExposure) {
        worstCaseExposure = digitPayout;
      }
    }
    worstCaseExposure = Math.round(worstCaseExposure * 100) / 100;

    // Atomically check and deduct user balance (prevents concurrent double-spend and blocks banned accounts)
    const updatedUser = await User.findOneAndUpdate(
      {
        clerkId: currentUserData.id,
        isBanned: { $ne: true },
        balance: { $gte: initAmount },
      },
      { $inc: { balance: -initAmount } },
      { returnDocument: "after" },
    );

    if (!updatedUser) {
      const existing: any = await User.findOne({ clerkId: currentUserData.id }).lean();
      if (!existing) {
        return { success: false, message: "User not found" };
      }
      if (existing.isBanned) {
        return {
          success: false,
          message: existing.banReason
            ? `Account suspended: ${existing.banReason}`
            : "Your account has been suspended.",
        };
      }
      return { success: false, message: "Insufficient balance" };
    }

    deductedClerkId = currentUserData.id;
    deductedInitAmount = initAmount;

    // Atomically verify system reserve can cover worst-case combined round payout and credit the fee
    const updatedReserve = await Reserve.findOneAndUpdate(
      { balance: { $gte: worstCaseExposure } },
      { $inc: { balance: fee } },
      { returnDocument: "after" },
    );

    if (!updatedReserve) {
      await User.updateOne(
        { clerkId: currentUserData.id },
        { $inc: { balance: initAmount } },
      );
      deductedClerkId = null;
      return {
        success: false,
        message: "Insufficient reserve balance for this bet.",
      };
    }

    creditedReserveId = updatedReserve._id.toString();
    creditedFee = fee;

    // Create the bet (unique index on { gameId, userId } blocks concurrent duplicates)
    await Bet.create({
      userId: currentUserData.id,
      gameId,
      isColor,
      selected: normalizedSelected,
      amount: netAmount,
      initAmount,
      fee,
    });

    // Committed successfully
    deductedClerkId = null;
    creditedReserveId = null;

    return { success: true, message: "Bet placed successfully" };
  } catch (error: any) {
    // Rollback balance & reserve if bet creation failed (e.g. duplicate key 11000)
    if (deductedClerkId && deductedInitAmount > 0) {
      await User.updateOne(
        { clerkId: deductedClerkId },
        { $inc: { balance: deductedInitAmount } },
      ).catch((e) => console.error("Failed to rollback user balance:", e));
    }
    if (creditedReserveId && creditedFee > 0) {
      await Reserve.updateOne(
        { _id: creditedReserveId },
        { $inc: { balance: -creditedFee } },
      ).catch((e) => console.error("Failed to rollback reserve fee:", e));
    }

    if (error?.code === 11000) {
      return {
        success: false,
        message:
          "You are not allowed to place multiple contracts for a single game",
      };
    }

    console.error("Error placing bet:", error);
    return {
      success: false,
      message: "An error occurred while placing the bet",
    };
  }
}
