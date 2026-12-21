import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { fetchMonimePaymentCode } from "@/lib/monime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Use auth() (local JWT verification, zero network call to Clerk)
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = (await params).id;
    if (!id || !/^pmc-[A-Za-z0-9_-]+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid payment code ID" },
        { status: 400 }
      );
    }

    const paymentCode = await fetchMonimePaymentCode(id);

    // Prevent IDOR: ensure the authenticated user owns this payment code
    if (
      paymentCode.metadata?.userId &&
      paymentCode.metadata.userId !== userId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ paymentCode });
  } catch (error: any) {
    console.error("Error fetching payment code:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch payment code" },
      { status: 500 }
    );
  }
}
