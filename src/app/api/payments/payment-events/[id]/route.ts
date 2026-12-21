import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { connect } from "@/lib/db";
import Transaction from "@/model/transaction";
import {
  creditCompletedPaymentCode,
  fetchMonimePaymentCode,
  updatePaymentCodeTransactionStatus,
} from "@/lib/monime";

const POLL_INTERVAL_MS = 4000;
const MAX_STREAM_DURATION_MS = 11 * 60 * 1000; // 11 minutes

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // Use auth() (local JWT verification, zero network call to Clerk)
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id || !/^pmc-[A-Za-z0-9_-]+$/.test(id)) {
    return NextResponse.json(
      { error: "Invalid payment code ID" },
      { status: 400 },
    );
  }

  // Verify ownership before starting SSE stream
  try {
    const initialCode = await fetchMonimePaymentCode(id);
    if (
      initialCode.metadata?.userId &&
      initialCode.metadata.userId !== userId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Payment code not found" },
      { status: 404 },
    );
  }

  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();

  let isStreamClosed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const startedAt = Date.now();

  const closeStream = async () => {
    if (isStreamClosed) return;
    isStreamClosed = true;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    await writer.close().catch(() => {});
  };

  const writeEvent = async (payload: Record<string, unknown>) => {
    if (isStreamClosed) return;
    await writer.write(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
  };

  const pollStatus = async () => {
    if (isStreamClosed) return;

    if (Date.now() - startedAt > MAX_STREAM_DURATION_MS) {
      await writeEvent({ status: "expired", reason: "timeout" });
      await closeStream();
      return;
    }

    try {
      // Fast path: check if webhook already credited this transaction in DB
      await connect();
      const dbTx = (await Transaction.findOne({
        externalId: id,
      }).lean()) as any;
      if (dbTx?.status === "completed" && dbTx?.credited) {
        await writeEvent({ status: "completed", enable: false });
        await closeStream();
        return;
      }

      const paymentCode = await fetchMonimePaymentCode(id);

      if (paymentCode.status === "completed") {
        // Atomically credit user balance ONLY when Monime confirms `completed`
        await creditCompletedPaymentCode(paymentCode);
        await writeEvent({
          status: "completed",
          enable: paymentCode.enable,
        });
        await closeStream();
        return;
      }

      if (
        paymentCode.status === "expired" ||
        paymentCode.status === "cancelled"
      ) {
        await updatePaymentCodeTransactionStatus(id, paymentCode.status);
        await writeEvent({
          status: paymentCode.status,
          enable: paymentCode.enable,
        });
        await closeStream();
        return;
      }

      if (paymentCode.status === "processing") {
        await updatePaymentCodeTransactionStatus(id, "processing");
      }

      // Send current non-terminal status (`pending` or `processing`) and keep waiting
      await writeEvent({
        status: paymentCode.status,
        enable: paymentCode.enable,
      });

      if (!isStreamClosed) {
        timer = setTimeout(pollStatus, POLL_INTERVAL_MS);
      }
    } catch (error) {
      console.error("Error polling payment code status:", error);
      await closeStream();
    }
  };

  pollStatus().catch(async (error) => {
    console.error("Unhandled error in SSE pollStatus:", error);
    await closeStream();
  });

  request.signal.addEventListener("abort", () => {
    closeStream();
  });

  return new NextResponse(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
