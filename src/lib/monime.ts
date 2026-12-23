import crypto from "crypto";
import { connect } from "@/lib/db";
import User from "@/model/user";
import Transaction from "@/model/transaction";

export const MONIME_API_BASE = "https://api.monime.io/v1";
export const MONIME_API_VERSION = "caph.2025-08-23";
export const ALLOWED_MOMO_PROVIDERS = ["m17", "m18"] as const;
export type MomoProvider = (typeof ALLOWED_MOMO_PROVIDERS)[number];

export const MIN_RECHARGE_AMOUNT = 10;
export const MAX_RECHARGE_AMOUNT = 100000;
export const MIN_WITHDRAW_AMOUNT = 100;
export const MAX_WITHDRAW_AMOUNT = 100000;

export interface MonimeAmount {
  currency: string;
  value: number; // Minor units (e.g. cents: 1000 = 10.00 SLE)
}

export interface MonimePaymentCode {
  id: string;
  mode: "one_time" | "recurrent";
  status: "pending" | "processing" | "completed" | "expired" | "cancelled";
  name: string;
  amount: MonimeAmount;
  enable: boolean;
  expireTime: string;
  createTime?: string;
  ussdCode?: string | null;
  reference?: string;
  authorizedProviders?: string[];
  authorizedPhoneNumber?: string;
  customer?: {
    id?: string;
    name?: string;
    phoneNumber?: string;
  } | null;
  processedPaymentData?: {
    amount?: MonimeAmount;
    orderId?: string;
    paymentId?: string;
    [key: string]: unknown;
  } | null;
  metadata?: Record<string, string> | null;
}

export interface MonimePayout {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  amount: MonimeAmount;
  destination: {
    type: "momo" | "bank" | "wallet";
    providerId?: string;
    phoneNumber?: string;
    [key: string]: unknown;
  };
  failureDetail?: {
    code?: string;
    message?: string;
  } | null;
  metadata?: Record<string, string> | null;
  createTime?: string;
  updateTime?: string;
}

export interface MonimeProviderKyc {
  account: {
    id: string;
    name?: string;
    holderName?: string;
    metadata?: Record<string, unknown>;
  };
  provider: {
    id: string;
    type?: string;
    name?: string;
  };
}

export interface MonimeApiResponse<T> {
  success: boolean;
  messages?: string[];
  result?: T;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

function getMonimeConfig(apiKeyEnv: "payment" | "payout" = "payment") {
  const spaceId = process.env.MONIME_SPACE_ID;
  const apiKey =
    apiKeyEnv === "payout"
      ? process.env.MONIME_PAYOUT_API_KEY || process.env.MONIME_API_KEY
      : process.env.MONIME_API_KEY;

  if (!spaceId) {
    throw new Error("Missing MONIME_SPACE_ID environment variable");
  }
  if (!apiKey) {
    throw new Error(
      `Missing ${apiKeyEnv === "payout" ? "MONIME_PAYOUT_API_KEY" : "MONIME_API_KEY"} environment variable`,
    );
  }

  return { spaceId, apiKey };
}

export function normalizeSierraLeoneMobile(rawMobile: string): string | null {
  const digits = String(rawMobile || "").replace(/\D/g, "");
  // Accept 8 digits (e.g. 78123456), 9 digits with leading 0 (078123456), or 11 digits with 232 (23278123456)
  if (digits.length === 8) {
    return digits;
  }
  if (digits.length === 9 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  if (digits.length === 11 && digits.startsWith("232")) {
    return digits.slice(3);
  }
  return null;
}

export function toE164SierraLeone(eightDigitMobile: string): string {
  return `+232${eightDigitMobile}`;
}

export function validateAmount(
  rawAmount: unknown,
  min: number,
  max: number,
): { valid: true; amount: number } | { valid: false; message: string } {
  const num = typeof rawAmount === "number" ? rawAmount : Number(rawAmount);
  if (!Number.isFinite(num) || isNaN(num)) {
    return { valid: false, message: "Invalid amount" };
  }
  const rounded = Math.round(num * 100) / 100;
  if (rounded < min) {
    return { valid: false, message: `Amount must be at least ${min} SLE` };
  }
  if (rounded > max) {
    return { valid: false, message: `Amount cannot exceed ${max} SLE` };
  }
  return { valid: true, amount: rounded };
}

export async function monimeFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: Record<string, unknown>;
    idempotencyKey?: string;
    keyType?: "payment" | "payout";
  } = {},
): Promise<MonimeApiResponse<T>> {
  const { spaceId, apiKey } = getMonimeConfig(options.keyType ?? "payment");
  const method = options.method ?? "GET";

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Monime-Space-Id": spaceId,
    "Monime-Version": MONIME_API_VERSION,
  };

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  if (method === "POST" || method === "PATCH") {
    headers["Idempotency-Key"] = options.idempotencyKey || crypto.randomUUID();
  }

  const response = await fetch(`${MONIME_API_BASE}${path}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  let data: MonimeApiResponse<T>;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      `Monime API returned non-JSON response (HTTP ${response.status})`,
    );
  }

  if (!response.ok || !data.success) {
    const errMsg =
      data.error?.message ||
      data.messages?.[0] ||
      `Monime API error (HTTP ${response.status})`;
    console.log(errMsg);
    throw new Error(errMsg);
  }

  return data;
}

export async function fetchMonimePaymentCode(
  id: string,
): Promise<MonimePaymentCode> {
  const data = await monimeFetch<MonimePaymentCode>(
    `/payment-codes/${encodeURIComponent(id)}`,
    { method: "GET", keyType: "payment" },
  );
  if (!data.result) {
    throw new Error("Payment code not found");
  }
  return data.result;
}

export async function fetchMonimePayout(id: string): Promise<MonimePayout> {
  const data = await monimeFetch<MonimePayout>(
    `/payouts/${encodeURIComponent(id)}`,
    { method: "GET", keyType: "payout" },
  );
  if (!data.result) {
    throw new Error("Payout not found");
  }
  return data.result;
}

export async function fetchMonimeProviderKyc(
  providerId: MomoProvider,
  accountId: string,
): Promise<MonimeProviderKyc> {
  const data = await monimeFetch<MonimeProviderKyc>(
    `/provider-kyc/${encodeURIComponent(providerId)}?accountId=${encodeURIComponent(accountId)}`,
    { method: "GET", keyType: "payment" },
  );

  if (!data.result) {
    throw new Error("Account not found for this provider");
  }
  return data.result;
}

/**
 * Verify Monime webhook signature header (`monime-signature: t=<ts>,v1=<base64>`).
 * Per Monime docs:
 *  - signed_payload = `${t}_${rawBody}`
 *  - HMAC-SHA256 base64 digest
 *  - Constant-time comparison with crypto.timingSafeEqual
 *  - Replay protection: reject timestamps older than 5m or more than 60s in the future
 */
export function verifyMonimeWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | null,
  secret: string,
): { valid: boolean; reason?: string } {
  if (!signatureHeader) {
    return { valid: false, reason: "Missing monime-signature header" };
  }

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((part) => {
      const [key, ...rest] = part.split("=");
      return [key.trim(), rest.join("=").trim()];
    }),
  );

  const t = parts.t;
  const v1 = parts.v1;

  if (!t || !v1) {
    return { valid: false, reason: "Malformed monime-signature header" };
  }

  if (!/^\d+$/.test(t)) {
    return { valid: false, reason: "Malformed signature timestamp" };
  }

  const timestamp = Number(t);
  const now = Math.floor(Date.now() / 1000);
  if (now - timestamp > 300 || timestamp - now > 60) {
    return { valid: false, reason: "Signature timestamp outside tolerance" };
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${t}_`)
    .update(rawBody)
    .digest();

  const received = Buffer.from(v1, "base64");

  if (
    received.length !== expected.length ||
    !crypto.timingSafeEqual(received, expected)
  ) {
    return { valid: false, reason: "Invalid webhook signature" };
  }

  return { valid: true };
}

/**
 * Atomically credit a user's balance for a COMPLETED Monime payment code.
 * Safe against concurrent webhook + SSE calls and replay attacks.
 */
export async function creditCompletedPaymentCode(
  paymentCode: MonimePaymentCode,
  webhookEventId?: string,
): Promise<{ credited: boolean; alreadyCredited: boolean; amount?: number }> {
  if (paymentCode.status !== "completed") {
    return { credited: false, alreadyCredited: false };
  }

  const amountObj =
    paymentCode.processedPaymentData?.amount ?? paymentCode.amount;
  if (
    !amountObj ||
    amountObj.currency !== "SLE" ||
    !Number.isFinite(amountObj.value) ||
    amountObj.value <= 0
  ) {
    throw new Error(
      "Invalid payment amount or currency in Monime payment code",
    );
  }

  const paidAmountSLE = Math.round(amountObj.value) / 100;
  const metaCredit = Number(paymentCode.metadata?.amount);
  const clerkId = paymentCode.metadata?.userId;
  const mobile =
    paymentCode.metadata?.mobile || paymentCode.authorizedPhoneNumber || "";

  await connect();

  // First, check if we already have a Transaction for this externalId
  let existingTx = await Transaction.findOne({ externalId: paymentCode.id });

  const fallbackCreditSLE =
    Number.isFinite(metaCredit) && metaCredit > 0 && metaCredit <= paidAmountSLE
      ? Math.round(metaCredit * 100) / 100
      : paidAmountSLE;

  if (!existingTx) {
    if (!clerkId) {
      throw new Error(`Payment code ${paymentCode.id} missing metadata.userId`);
    }
    const dbUser = await User.findOne({ clerkId });
    if (!dbUser) {
      throw new Error(`User not found for clerkId ${clerkId}`);
    }

    try {
      existingTx = await Transaction.create({
        userId: dbUser._id,
        externalId: paymentCode.id,
        type: "recharge",
        amount: fallbackCreditSLE,
        fee: Math.max(
          0,
          Math.round((paidAmountSLE - fallbackCreditSLE) * 100) / 100,
        ),
        netAmount: fallbackCreditSLE,
        mobile,
        status: "pending",
        credited: false,
      });
    } catch (err: any) {
      // Handle race where another request created the transaction simultaneously
      if (err?.code === 11000) {
        existingTx = await Transaction.findOne({ externalId: paymentCode.id });
      } else {
        throw err;
      }
    }
  }

  if (!existingTx) {
    throw new Error("Failed to locate or create recharge transaction");
  }

  // Credit the wallet amount (never more than what Monime confirmed was paid)
  const txCredit =
    typeof existingTx.netAmount === "number" && existingTx.netAmount > 0
      ? existingTx.netAmount
      : existingTx.amount;
  const creditAmountSLE =
    txCredit > 0 && txCredit <= paidAmountSLE ? txCredit : paidAmountSLE;

  // Atomically claim the credit so it can ONLY ever happen once
  const claimed = await Transaction.findOneAndUpdate(
    { _id: existingTx._id, credited: { $ne: true } },
    {
      $set: {
        status: "completed",
        credited: true,
        amount: creditAmountSLE,
        netAmount: creditAmountSLE,
        ...(webhookEventId ? { webhookEventId } : {}),
      },
    },
    { returnDocument: "after" },
  );

  if (!claimed) {
    return {
      credited: false,
      alreadyCredited: true,
      amount: existingTx.amount,
    };
  }

  // Credit user balance atomically
  await User.updateOne(
    { _id: claimed.userId },
    {
      $inc: { balance: creditAmountSLE },
      $set: { lastpaymentId: paymentCode.id },
    },
  );

  return { credited: true, alreadyCredited: false, amount: creditAmountSLE };
}

/**
 * Update a non-completed payment code status (e.g. processing, expired, cancelled).
 */
export async function updatePaymentCodeTransactionStatus(
  paymentCodeId: string,
  status: "pending" | "processing" | "expired" | "cancelled",
  webhookEventId?: string,
): Promise<void> {
  await connect();
  await Transaction.updateOne(
    { externalId: paymentCodeId, status: { $ne: "completed" } },
    {
      $set: {
        status,
        ...(webhookEventId ? { webhookEventId } : {}),
      },
    },
  );
}

/**
 * Atomically settle a payout webhook (`payout.completed` or `payout.failed`).
 * On `payout.failed`, atomically refunds the user's balance exactly once.
 */
export async function settlePayoutFromWebhook(
  payoutId: string,
  outcome: "completed" | "failed",
  failureReason?: string,
  webhookEventId?: string,
): Promise<{ updated: boolean; refunded: boolean }> {
  await connect();

  if (outcome === "completed") {
    const res = await Transaction.findOneAndUpdate(
      {
        externalId: payoutId,
        type: "withdraw",
        status: { $in: ["pending", "processing"] },
      },
      {
        $set: {
          status: "completed",
          ...(webhookEventId ? { webhookEventId } : {}),
        },
      },
      { new: true },
    );
    return { updated: Boolean(res), refunded: false };
  }

  // outcome === "failed" -> atomically transition to failed & mark refunded: true once
  const failedTx = await Transaction.findOneAndUpdate(
    {
      externalId: payoutId,
      type: "withdraw",
      refunded: { $ne: true },
      status: { $ne: "completed" },
    },
    {
      $set: {
        status: "failed",
        refunded: true,
        failureReason: failureReason || "Payout failed",
        ...(webhookEventId ? { webhookEventId } : {}),
      },
    },
    { new: true },
  );

  if (!failedTx) {
    return { updated: false, refunded: false };
  }

  // Refund the deducted balance atomically
  await User.updateOne(
    { _id: failedTx.userId },
    { $inc: { balance: failedTx.amount } },
  );

  return { updated: true, refunded: true };
}
