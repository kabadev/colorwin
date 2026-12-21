import type { User as ClerkUser } from "@clerk/nextjs/server";
import User from "@/model/user";
import { mongooseConnect } from "@/lib/mongoose";

/**
 * Ensures a MongoDB User document exists for the authenticated Clerk user.
 * Also re-links an existing user document by email if the Clerk instance/clerkId changed.
 */
export async function ensureDbUser(clerkUser: ClerkUser) {
  await mongooseConnect();

  const existingByClerkId = await User.findOne({ clerkId: clerkUser.id });
  if (existingByClerkId) return existingByClerkId;

  const email =
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    `${clerkUser.id}@colorwin.local`;

  // If a user with this email already exists (e.g. from a previous Clerk instance),
  // re-link their clerkId instead of failing on the unique `email` index.
  const existingByEmail = await User.findOneAndUpdate(
    { email },
    {
      $set: {
        clerkId: clerkUser.id,
        firstName: clerkUser.firstName || undefined,
        lastName: clerkUser.lastName || undefined,
        photo: clerkUser.imageUrl || "/cwinlogo1.png",
      },
    },
    { returnDocument: "after" }
  );
  if (existingByEmail) return existingByEmail;

  try {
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
  } catch (err: any) {
    // Handle concurrent request race on unique index
    if (err?.code === 11000) {
      return (
        (await User.findOne({ clerkId: clerkUser.id })) ||
        (await User.findOne({ email }))
      );
    }
    throw err;
  }
}
