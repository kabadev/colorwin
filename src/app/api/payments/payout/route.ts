import crypto from "crypto";
import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { connect } from "@/lib/db";
import { ensureDbUser } from "@/lib/ensureUser";
import User from "@/model/user";
import Transaction from "@/model/transaction";
import { getPlatformSettings } from "@/model/settings";
import {
  ALLOWED_MOMO_PROVIDERS,
  MAX_WITHDRAW_AMOUNT,
  MIN_WITHDRAW_AMOUNT,
  MomoProvider,
  MonimePayout,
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

    await connect();
    await ensureDbUser(clerkUser);

    // Load configurable payout processing fee (default 2%)
    const { payoutFeePercent } = await getPlatformSettings();
    const grossAmount = amountCheck.amount;
    const processingFee =
      Math.round(grossAmount * (payoutFeePercent / 100) * 100) / 100;
    const netPayoutAmount =
      Math.round((grossAmount - processingFee) * 100) / 100;

    if (netPayoutAmount < 1) {
      return NextResponse.json(
        {
          success: false,
          message: "Withdrawal amount after processing fee must be at least 1 SLE",
        },
        { status: 400 },
      );
    }

    // Atomically verify account is not banned, has sufficient balance, and deduct BEFORE calling Monime
    // Prevents concurrent double-withdrawal race conditions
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
      const existingUser = (await User.findOne({
        clerkId: clerkUser.id,
      }).lean()) as any;
      if (!existingUser) {
        return NextResponse.json(
          { success: false, message: "User not found in database" },
          { status: 404 },
        );
      }
      if (existingUser.isBanned) {
        return NextResponse.json(
          {
            success: false,
            message: existingUser.banReason
              ? `Account suspended: ${existingUser.banReason}`
              : "Your account is suspended and cannot withdraw.",
          },
          { status: 403 },
        );
      }
      return NextResponse.json(
        {
          success: false,
          message: `Insufficient balance. Your balance is ${existingUser.balance} SLE.`,
        },
        { status: 400 },
      );
    }

    deductedUserId = updatedUser._id.toString();
    deductedAmount = amountCheck.amount;

    const fullName =
      [updatedUser.firstName, updatedUser.lastName]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      (typeof body?.fullName === "string" ? body.fullName.trim() : "") ||
      updatedUser.username ||
      "Color Win User";

    // Create pending transaction record first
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

    const e164Mobile = toE164SierraLeone(cleanMobile);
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
        feePercent: payoutFeePercent.toString(),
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

    // Link Monime payout ID and status to our transaction record
    await Transaction.updateOne(
      { _id: tx._id },
      {
        $set: {
          externalId: payout.id,
          status: payout.status || "pending",
        },
      },
    );

    // Balance is now committed; async failures will be refunded via `payout.failed` webhook
    deductedUserId = null;

    return NextResponse.json({
      success: true,
      payout,
      paymentCode: payout, // Keep backward compatibility with existing frontend callers
    });
  } catch (error: any) {
    console.error("Error processing withdrawal:", error);

    // Refund user balance if we deducted it and the Monime API call failed synchronously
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
                failureReason: error?.message || "Monime payout request failed",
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
