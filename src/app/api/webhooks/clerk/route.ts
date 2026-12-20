import { Webhook } from "svix";
import { headers } from "next/headers";
import { clerkClient, WebhookEvent } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import User from "@/model/user";
import { connect } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const WEBHOOK_SECRET =
      process.env.CLERK_WEBHOOK_SIGNING_SECRET || process.env.WEBHOOK_SECRET;

    if (!WEBHOOK_SECRET) {
      console.error("Missing CLERK_WEBHOOK_SIGNING_SECRET / WEBHOOK_SECRET");
      return NextResponse.json(
        { success: false, message: "Webhook secret not configured" },
        { status: 500 }
      );
    }

    const headerPayload = await headers();
    const svix_id = headerPayload.get("svix-id");
    const svix_timestamp = headerPayload.get("svix-timestamp");
    const svix_signature = headerPayload.get("svix-signature");

    if (!svix_id || !svix_timestamp || !svix_signature) {
      return NextResponse.json(
        { success: false, message: "Missing Svix signature headers" },
        { status: 400 }
      );
    }

    const body = await req.text();
    const wh = new Webhook(WEBHOOK_SECRET);

    try {
      // In svix v2, verify() throws on invalid signature and returns void/undefined
      wh.verify(body, {
        "svix-id": svix_id,
        "svix-timestamp": svix_timestamp,
        "svix-signature": svix_signature,
      });
    } catch (err) {
      console.error("Error verifying Clerk webhook:", err);
      return NextResponse.json(
        { success: false, message: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const evt = JSON.parse(body) as WebhookEvent;
    await connect();

    if (evt.type === "user.created") {
      const {
        id,
        email_addresses,
        image_url,
        first_name,
        last_name,
        username,
      } = evt.data;

      const email = email_addresses?.[0]?.email_address || "";
      const savedUser = await User.findOneAndUpdate(
        { clerkId: id },
        {
          $setOnInsert: {
            clerkId: id,
            email,
            username: username || email.split("@")[0] || id,
            firstName: first_name || "",
            lastName: last_name || "",
            photo: image_url || "",
          },
        },
        { upsert: true, new: true }
      );

      const client = await clerkClient();
      await client.users.updateUserMetadata(id, {
        publicMetadata: {
          _id: savedUser._id.toString(),
        },
      });

      return NextResponse.json(
        {
          message: "User synced successfully",
          success: true,
          data: savedUser,
        },
        { status: 200 }
      );
    }

    if (evt.type === "user.updated") {
      const {
        id,
        email_addresses,
        image_url,
        first_name,
        last_name,
        username,
      } = evt.data;

      const email = email_addresses?.[0]?.email_address;
      await User.updateOne(
        { clerkId: id },
        {
          $set: {
            ...(email ? { email } : {}),
            ...(username ? { username } : {}),
            firstName: first_name || "",
            lastName: last_name || "",
            ...(image_url ? { photo: image_url } : {}),
          },
        }
      );

      return NextResponse.json({ success: true, message: "User updated" });
    }

    if (evt.type === "user.deleted" && evt.data.id) {
      await User.deleteOne({ clerkId: evt.data.id });
      return NextResponse.json({ success: true, message: "User deleted" });
    }

    return NextResponse.json({ success: true, received: evt.type });
  } catch (error: any) {
    console.error("Clerk webhook error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: errorMessage },
      { status: 500 }
    );
  }
}
