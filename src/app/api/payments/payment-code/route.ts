import crypto from "crypto";
import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { connect } from "@/lib/db";
import { ensureDbUser } from "@/lib/ensureUser";
import User from "@/model/user";
import Transaction from "@/model/transaction";
import {
  ALLOWED_MOMO_PROVIDERS,
  MAX_RECHARGE_AMOUNT,
  MIN_RECHARGE_AMOUNT,
  MonimePaymentCode,
  monimeFetch,
  normalizeSierraLeoneMobile,
  toE164SierraLeone,
  validateAmount,
} from "@/lib/monime";

export async function POST(request: Request) {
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
      MIN_RECHARGE_AMOUNT,
      MAX_RECHARGE_AMOUNT,
    );
    if (!amountCheck.valid) {
      return NextResponse.json(
        { success: false, message: amountCheck.message },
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
    const dbUser = await ensureDbUser(clerkUser);
    if (!dbUser) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 },
      );
    }

    const customerName =
      [dbUser.firstName, dbUser.lastName].filter(Boolean).join(" ").trim() ||
      (typeof body?.fullName === "string" ? body.fullName.trim() : "") ||
      dbUser.username ||
      "Color Win User";

    const e164Mobile = toE164SierraLeone(cleanMobile);
    const reference =
      `cw_${dbUser._id.toString().slice(-8)}_${Date.now()}`.slice(0, 64);
    const idempotencyKey = crypto.randomUUID();

    // Monime caph.2025-08-23 Payment Code creation payload
    const monimePayload = {
      name: "Color Win Recharge",
      mode: "one_time",
      enable: true,
      amount: {
        currency: "SLE",
        value: Math.round(amountCheck.amount * 100),
      },
      duration: "10m",
      customer: {
        name: customerName,
      },
      reference,
      // authorizedProviders: [...ALLOWED_MOMO_PROVIDERS],
      // authorizedPhoneNumber: e164Mobile,
      metadata: {
        amount: amountCheck.amount.toString(),
        name: customerName,
        userId: clerkUser.id,
        mobile: cleanMobile,
      },
    };

    const data = await monimeFetch<MonimePaymentCode>("/payment-codes", {
      method: "POST",
      body: monimePayload,
      idempotencyKey,
      keyType: "payment",
    });

    const paymentCode = data.result;
    if (!paymentCode?.id) {
      return NextResponse.json(
        { success: false, error: "Invalid response from Monime" },
        { status: 502 },
      );
    }

    // Record pending recharge transaction for reconciliation & idempotency
    await Transaction.create({
      userId: dbUser._id,
      externalId: paymentCode.id,
      type: "recharge",
      amount: amountCheck.amount,
      mobile: cleanMobile,
      status: paymentCode.status || "pending",
      credited: false,
    });

    return NextResponse.json({ success: true, paymentCode });
  } catch (error: any) {
    console.error("Error creating payment code:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to create payment code",
      },
      { status: 500 },
    );
  }
}
