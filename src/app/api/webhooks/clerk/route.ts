import { createUser } from "@/actions/userActions";
import User from "@/model/user";
import { clerkClient, WebhookEvent } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook, WebhookRequiredHeaders } from "svix";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const payloadString = JSON.stringify(payload);
    // const headerPayload = headers() as  WebhookRequiredHeaders;

    // Get the headers
    const headerPayload = headers();
    const svix_id = headerPayload.get("svix-id");
    const svix_timestamp = headerPayload.get("svix-timestamp");
    const svix_signature = headerPayload.get("svix-signature");
    // Get the body

    const wh = new Webhook(process.env.CLERK_SECRET_KEY!);

    // let evt: WebhookEvent;

    const evt = wh.verify(payloadString, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    } as WebhookRequiredHeaders) as WebhookEvent;

    // Verify the payload with the headers

    const eventType = evt.type;

    // CREATE User in mongodb
    if (eventType === "user.created") {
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
        username: username!,
        firstName: first_name,
        lastName: last_name,
        photo: image_url,
      };
      console.log(user);
      const newUser = await createUser(user);

      if (newUser) {
        await clerkClient.users.updateUserMetadata(id, {
          publicMetadata: {
            userId: newUser._id,
          },
        });
        return NextResponse.json({
          message: "New user created",
          user: newUser,
        });
      } else {
        return NextResponse.json({
          message: "Error ",
        });
      }
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message });
  }
}
