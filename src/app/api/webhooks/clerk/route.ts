import { Webhook } from "svix";
import { headers } from "next/headers";
import { clerkClient, WebhookEvent } from "@clerk/nextjs/server";
import { createUser } from "@/actions/userActions";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    // Get the Clerk Webhook Secret from environment variables
    const WEBHOOK_SECRET = process.env.CLERK_SECRET_KEY;

    if (!WEBHOOK_SECRET) {
      throw new Error(
        "Please add WEBHOOK_SECRET from Clerk Dashboard to .env or .env.local"
      );
    }

    // Get the headers from the request
    const headerPayload = headers();
    const svixId = headerPayload.get("svix-id");
    const svixTimestamp = headerPayload.get("svix-timestamp");
    const svixSignature = headerPayload.get("svix-signature");

    // Check if all required headers are present
    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required Svix headers",
        },
        { status: 400 }
      );
    }

    // Get the body of the request
    const payload = await req.json();
    const body = JSON.stringify(payload);

    // Create a new Svix instance with the secret
    const wh = new Webhook(WEBHOOK_SECRET);

    // Verify the payload with the headers
    const evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;

    // Process different event types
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
        username: username || "", // Provide a default empty string if username is undefined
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

      // Update Clerk user metadata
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
      // Handle other event types if necessary
      return NextResponse.json({
        success: false,
        message: "Event type not supported",
      });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message });
  }
}
