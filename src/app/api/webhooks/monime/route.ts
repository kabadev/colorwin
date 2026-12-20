import { NextResponse } from "next/server";
import {
  creditCompletedPaymentCode,
  fetchMonimePaymentCode,
  settlePayoutFromWebhook,
  updatePaymentCodeTransactionStatus,
  verifyMonimeWebhookSignature,
} from "@/lib/monime";

interface MonimeWebhookEnvelope {
  apiVersion?: string;
  event?: {
    id?: string;
    name?: string;
    timestamp?: string;
  };
  object?: {
    id?: string;
    type?: string;
  };
  data?: {
    id?: string;
    status?: string;
    failureDetail?: {
      code?: string;
      message?: string;
    };
    [key: string]: unknown;
  };
}

export async function POST(request: Request) {
  const webhookSecret = process.env.MONIME_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("MONIME_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  // CRITICAL: Read raw bytes before any JSON parsing so HMAC signature matches exactly
  const rawBody = Buffer.from(await request.arrayBuffer());
  const signatureHeader = request.headers.get("monime-signature");

  const verification = verifyMonimeWebhookSignature(
    rawBody,
    signatureHeader,
    webhookSecret
  );

  if (!verification.valid) {
    console.warn("Rejected Monime webhook:", verification.reason);
    return NextResponse.json(
      { error: verification.reason || "Invalid signature" },
      { status: 401 }
    );
  }

  let payload: MonimeWebhookEnvelope;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const eventId = payload.event?.id;
  const eventName = payload.event?.name;
  const objectId = payload.object?.id || payload.data?.id;

  if (!eventName || !objectId) {
    return NextResponse.json(
      { error: "Missing event name or object id" },
      { status: 400 }
    );
  }

  try {
    switch (eventName) {
      case "payment_code.completed":
      case "payment_code.processed": {
        // Fetch authoritative Payment Code object from Monime API to verify status & amount
        const paymentCode = await fetchMonimePaymentCode(objectId);
        if (paymentCode.status === "completed") {
          await creditCompletedPaymentCode(paymentCode, eventId);
        } else if (paymentCode.status === "processing") {
          await updatePaymentCodeTransactionStatus(
            objectId,
            "processing",
            eventId
          );
        }
        break;
      }

      case "payment_code.expired": {
        await updatePaymentCodeTransactionStatus(objectId, "expired", eventId);
        break;
      }

      case "payment_code.cancelled": {
        await updatePaymentCodeTransactionStatus(
          objectId,
          "cancelled",
          eventId
        );
        break;
      }

      case "payout.completed": {
        await settlePayoutFromWebhook(objectId, "completed", undefined, eventId);
        break;
      }

      case "payout.failed": {
        const failureReason =
          payload.data?.failureDetail?.message ||
          payload.data?.failureDetail?.code ||
          "Payout failed";
        await settlePayoutFromWebhook(
          objectId,
          "failed",
          failureReason,
          eventId
        );
        break;
      }

      default:
        // Acknowledge other events cleanly so Monime does not retry them
        break;
    }

    return NextResponse.json({ received: true, event: eventName });
  } catch (error: any) {
    console.error(`Error handling Monime webhook ${eventName} (${objectId}):`, error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
