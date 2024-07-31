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
      console.error("Missing required Svix headers", {
        svixId,
        svixTimestamp,
        svixSignature,
      });
      return NextResponse.json(
        {
          success: false,
          message: "Missing required Svix headers",
        },
        { status: 400 }
      );
    }

    let payload;
    try {
      payload = await req.json();
    } catch (error) {
      console.error("Invalid JSON payload", error);
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON payload",
        },
        { status: 400 }
      );
    }

    const body = JSON.stringify(payload);
    console.log("Payload body:", body);

    const wh = new Webhook(WEBHOOK_SECRET);

    try {
      const evt = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as WebhookEvent;

      console.log("Verified event:", evt);

      if (evt.type === "user.created") {
        const {
          id,
          email_addresses,
          image_url,
          first_name,
          last_name,
          username,
        } = evt.data;
        const user = {
          clerkId: id,
          email: email_addresses[0].email_address,
          username: username || "",
          firstName: first_name,
          lastName: last_name,
          photo: image_url,
        };

        const newUser = await createUser(user);

        if (!newUser) {
          return NextResponse.json({
            success: false,
            message: "User record could not be saved",
          });
        }

        await clerkClient.users.updateUserMetadata(id, {
          publicMetadata: {
            userId: newUser._id,
          },
        });

        return NextResponse.json({
          success: true,
          message: "New user created",
          user: newUser,
        });
      } else {
        return NextResponse.json({
          success: false,
          message: "Event type not supported",
        });
      }
    } catch (error: any) {
      console.error("Verification failed", error);
      return NextResponse.json(
        {
          success: false,
          message: `Verification failed: ${error.message}`,
        },
        { status: 400 }
      );
    }
  } catch (err: any) {
    console.error("An unexpected error occurred", err);
    return NextResponse.json({ success: false, message: err.message });
  }
}
