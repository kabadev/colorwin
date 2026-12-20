import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { fetchMonimePayout } from "@/lib/monime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = (await params).id;
    if (!id || !/^pyt-[A-Za-z0-9_-]+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid payout ID" },
        { status: 400 }
      );
    }

    const payout = await fetchMonimePayout(id);

    if (payout.metadata?.userId && payout.metadata.userId !== clerkUser.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ payout });
  } catch (error: any) {
    console.error("Error fetching payout:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch payout" },
      { status: 500 }
    );
  }
}
