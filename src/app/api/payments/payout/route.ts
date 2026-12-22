import crypto from "crypto";
import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { connect } from "@/lib/db";
import { ensureDbUser } from "@/lib/ensureUser";
import { checkRateLimit } from "@/lib/rateLimit";
import User from "@/model/user";
import Transaction from "@/model/transaction";
import { getPlatformSettings } from "@/model/settings";
import {
  ALLOWED_MOMO_PROVIDERS,
  MAX_WITHDRAW_AMOUNT,
  MIN_WITHDRAW_AMOUNT,
  MomoProvider,
  MonimePayout,
  fetchMonimeProviderKyc,
  monimeFetch,
  normalizeSierraLeoneMobile,
  toE164SierraLeone,
  validateAmount,
} from "@/lib/monime";

export async function POST(request: Request) {
  let deductedUserId: string | null = null;
  let deductedAmount = 0;
  let pendingTxId: string | null = null;

  try {
    const clerkUser = await currentUser();
    if (!clerkUser?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    // 1. Per-user API rate limit (max 3 withdrawal requests/minute)
    const rl = checkRateLimit(`payout:${clerkUser.id}`, 3, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many withdrawal attempts. Please wait ${rl.retryAfterSeconds}s.`,
        },
        { status: 429 },
      );
    }

    const body = await request.json();

    const amountCheck = validateAmount(
      body?.amount,
      MIN_WITHDRAW_AMOUNT,
      MAX_WITHDRAW_AMOUNT,
    );
    if (!amountCheck.valid) {
      return NextResponse.json(
        { success: false, message: amountCheck.message },
        { status: 400 },
      );
    }

    const provider = body?.provider as MomoProvider;
    if (!ALLOWED_MOMO_PROVIDERS.includes(provider)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid mobile money provider. Allowed: m17, m18",
        },
        { status: 400 },
      );
    }

    const cleanMobile = normalizeSierraLeoneMobile(body?.mobile);
    if (!cleanMobile) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid 8-digit Sierra Leone mobile number is required",
        },
        { status: 400 },
      );
    }

    const e164Mobile = toE164SierraLeone(cleanMobile);

    // 2. Server-side Provider KYC enforcement (cannot be bypassed via curl/API)
    let kycHolderName = "";
    try {
      let kyc;
      try {
        kyc = await fetchMonimeProviderKyc(provider, e164Mobile);
      } catch {
        kyc = await fetchMonimeProviderKyc(provider, `0${cleanMobile}`);
      }
      kycHolderName =
        kyc.account?.holderName?.trim() || kyc.account?.name?.trim() || "";
    } catch {
      return NextResponse.json(
        {
          success: false,
          message:
            "Mobile money account could not be verified with the selected provider. Please check the number and provider.",
        },
        { status: 400 },
      );
    }

    await connect();
    const dbUser = await ensureDbUser(clerkUser);
    if (!dbUser) {
      return NextResponse.json(
        { success: false, message: "User not found in database" },
        { status: 404 },
      );
    }

    if (dbUser.isBanned) {
      return NextResponse.json(
        {
          success: false,
          message: dbUser.banReason
            ? `Account suspended: ${dbUser.banReason}`
            : "Your account is suspended and cannot withdraw.",
        },
        { status: 403 },
      );
    }

    // 3. Load configurable withdrawal policy & fees
    const settings = await getPlatformSettings();
    const grossAmount = amountCheck.amount;
    const processingFee =
      Math.round(grossAmount * (settings.payoutFeePercent / 100) * 100) / 100;
    const netPayoutAmount =
      Math.round((grossAmount - processingFee) * 100) / 100;

    if (netPayoutAmount < 1) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Withdrawal amount after processing fee must be at least 1 SLE",
        },
        { status: 400 },
      );
    }

    // 4. Withdrawal Cooldown Check
    if (settings.withdrawCooldownMinutes > 0) {
      const cooldownCutoff = new Date(
        Date.now() - settings.withdrawCooldownMinutes * 60_000,
      );
      const recentTx: any = await Transaction.findOne({
        userId: dbUser._id,
        type: "withdraw",
        status: { $nin: ["failed", "rejected", "cancelled"] },
        createdAt: { $gte: cooldownCutoff },
      })
        .sort({ createdAt: -1 })
        .lean();

      if (recentTx) {
        const waitMin = Math.max(
          1,
          Math.ceil(
            (new Date(recentTx.createdAt).getTime() +
              settings.withdrawCooldownMinutes * 60_000 -
              Date.now()) /
              60_000,
          ),
        );
        return NextResponse.json(
          {
            success: false,
            message: `Please wait ${waitMin} minute(s) before making another withdrawal.`,
          },
          { status: 429 },
        );
      }
    }

    // 5. Daily Withdrawal Cap Check (rolling 24h)
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const dailyAgg = await Transaction.aggregate([
      {
        $match: {
          userId: dbUser._id,
          type: "withdraw",
          status: {
            $in: ["completed", "pending", "processing", "awaiting_approval"],
          },
          createdAt: { $gte: dayAgo },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const withdrawnLast24h = Number(dailyAgg?.[0]?.total || 0);
    if (withdrawnLast24h + grossAmount > settings.dailyWithdrawLimit) {
      const remaining = Math.max(
        0,
        Math.round((settings.dailyWithdrawLimit - withdrawnLast24h) * 100) / 100,
      );
      return NextResponse.json(
        {
          success: false,
          message: `Daily withdrawal limit is SLE ${settings.dailyWithdrawLimit.toLocaleString()}. Remaining today: SLE ${remaining.toLocaleString()}.`,
        },
        { status: 400 },
      );
    }

    // 6. Atomically verify account is not banned, has sufficient balance, and deduct BEFORE calling Monime
    const updatedUser = await User.findOneAndUpdate(
      {
        clerkId: clerkUser.id,
        isBanned: { $ne: true },
        balance: { $gte: grossAmount },
      },
      { $inc: { balance: -grossAmount } },
      { returnDocument: "after" },
    );

    if (!updatedUser) {
      return NextResponse.json(
        {
          success: false,
          message: `Insufficient balance. Your balance is ${dbUser.balance} SLE.`,
        },
        { status: 400 },
      );
    }

    deductedUserId = updatedUser._id.toString();
    deductedAmount = grossAmount;

    const fullName =
      kycHolderName ||
      [updatedUser.firstName, updatedUser.lastName]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      (typeof body?.fullName === "string" ? body.fullName.trim() : "") ||
      updatedUser.username ||
      "Color Win User";

    // 7. High-Value Withdrawal Admin Approval Queue
    const requiresApproval =
      settings.withdrawApprovalThreshold > 0 &&
      grossAmount > settings.withdrawApprovalThreshold;

    if (requiresApproval) {
      const approvalTx = await Transaction.create({
        userId: updatedUser._id,
        type: "withdraw",
        amount: grossAmount,
        fee: processingFee,
        netAmount: netPayoutAmount,
        mobile: cleanMobile,
        provider,
        status: "awaiting_approval",
        refunded: false,
      });

      deductedUserId = null; // Held cleanly until admin approves or rejects (refunds)

      return NextResponse.json({
        success: true,
        requiresApproval: true,
        transactionId: approvalTx._id.toString(),
        message: `Withdrawals above SLE ${settings.withdrawApprovalThreshold.toLocaleString()} require admin approval. Your request is queued.`,
      });
    }

    // 8. Create pending transaction record first
    const tx = await Transaction.create({
      userId: updatedUser._id,
      type: "withdraw",
      amount: grossAmount,
      fee: processingFee,
      netAmount: netPayoutAmount,
      mobile: cleanMobile,
      provider,
      status: "pending",
      refunded: false,
    });
    pendingTxId = tx._id.toString();

    const idempotencyKey = crypto.randomUUID();

    // Monime caph.2025-08-23 Payout creation payload (sends netAmount after processing fee)
    const monimePayload: Record<string, unknown> = {
      amount: {
        currency: "SLE",
        value: Math.round(netPayoutAmount * 100),
      },
      destination: {
        type: "momo",
        providerId: provider,
        phoneNumber: e164Mobile,
      },
      metadata: {
        amount: grossAmount.toString(),
        fee: processingFee.toString(),
        feePercent: settings.payoutFeePercent.toString(),
        netAmount: netPayoutAmount.toString(),
        name: fullName,
        userId: clerkUser.id,
        mobile: cleanMobile,
        provider,
        transactionId: tx._id.toString(),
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
      idempotencyKey,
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
      },
    );

    deductedUserId = null;

    return NextResponse.json({
      success: true,
      requiresApproval: false,
      payout,
      paymentCode: payout,
    });
  } catch (error: any) {
    console.error("Error processing withdrawal:", error);

    if (deductedUserId && deductedAmount > 0) {
      try {
        await connect();
        await User.updateOne(
          { _id: deductedUserId },
          { $inc: { balance: deductedAmount } },
        );
        if (pendingTxId) {
          await Transaction.updateOne(
            { _id: pendingTxId },
            {
              $set: {
                status: "failed",
                refunded: true,
                failureReason:
                  error?.message || "Monime payout request failed",
              },
            },
          );
        }
      } catch (refundErr) {
        console.error(
          "CRITICAL: Failed to refund user after payout error:",
          refundErr,
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to process withdrawal",
      },
      { status: 500 },
    );
  }
}
