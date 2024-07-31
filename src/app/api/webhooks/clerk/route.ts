import { Webhook } from "svix";
import { headers } from "next/headers";
import { clerkClient, WebhookEvent } from "@clerk/nextjs/server";
import { createUser } from "@/actions/userActions";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const WEBHOOK_SECRET = process.env.CLERK_SECRET_KEY;

    if (!WEBHOOK_SECRET) {
      throw new Error(
        "Please add WEBHOOK_SECRET from Clerk Dashboard to .env or .env.local"
      );
    }

    const headerPayload = headers();
    const svixId = headerPayload.get("svix-id");
    const svixTimestamp = headerPayload.get("svix-timestamp");
    const svixSignature = headerPayload.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required Svix headers",
        },
        { status: 400 }
      );
    }

    // Get the body and ensure it is correctly formatted
    let payload;
    try {
      payload = await req.json();
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON payload",
        },
        { status: 400 }
      );
    }

    const body = JSON.stringify(payload);
    const wh = new Webhook(WEBHOOK_SECRET);

    // Verify the payload with the headers
    try {
      const evt = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as WebhookEvent;

      // Process event
      if (evt.type === "user.created") {
        // Handle user creation logic here...
      } else {
        return NextResponse.json({
          success: false,
          message: "Event type not supported",
        });
      }
    } catch (error: any) {
      return NextResponse.json(
        {
          success: false,
          message: `Verification failed: ${error.message}`,
        },
        { status: 400 }
      );
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message });
  }
}
