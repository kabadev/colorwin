import type { User as ClerkUser } from "@clerk/nextjs/server";
import User from "@/model/user";
import { mongooseConnect } from "@/lib/mongoose";

/**
 * Ensures a MongoDB User document exists for the authenticated Clerk user.
 * Prevents "User not found" / null errors if the Clerk webhook hasn't fired yet
 * or when developing locally.
 */
export async function ensureDbUser(clerkUser: ClerkUser) {
  await mongooseConnect();

  const existing = await User.findOne({ clerkId: clerkUser.id });
  if (existing) return existing;

  const email =
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    `${clerkUser.id}@colorwin.local`;

  const created = await User.findOneAndUpdate(
    { clerkId: clerkUser.id },
    {
      $setOnInsert: {
        clerkId: clerkUser.id,
        email,
        username: clerkUser.username || email.split("@")[0] || clerkUser.id,
        firstName: clerkUser.firstName || "",
        lastName: clerkUser.lastName || "",
        photo: clerkUser.imageUrl || "/cwinlogo1.png",
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  return created;
}
