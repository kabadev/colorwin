import { NextResponse } from "next/server";
import {
  settlePayoutFromWebhook,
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
  const webhookSecret =
    process.env.MONIME_PAYOUT_WEBHOOK_SECRET ||
    process.env.MONIME_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("MONIME_PAYOUT_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const rawBody = Buffer.from(await request.arrayBuffer());
  const signatureHeader = request.headers.get("monime-signature");

  const verification = verifyMonimeWebhookSignature(
    rawBody,
    signatureHeader,
    webhookSecret
  );

  if (!verification.valid) {
    console.warn("Rejected Monime payout webhook:", verification.reason);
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
        break;
    }

    return NextResponse.json({ received: true, event: eventName });
  } catch (error: any) {
    console.error(
      `Error handling Monime payout webhook ${eventName} (${objectId}):`,
      error
    );
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
