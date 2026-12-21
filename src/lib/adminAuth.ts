import { currentUser } from "@clerk/nextjs/server";
import { mongooseConnect } from "@/lib/mongoose";
import User from "@/model/user";

function parseCsvEnv(value: string | undefined): Set<string> {
  return new Set(
    (value || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function checkIsAdmin(): Promise<{
  isAdmin: boolean;
  clerkId: string | null;
  email: string | null;
}> {
  const clerkUser = await currentUser();
  if (!clerkUser?.id) {
    return { isAdmin: false, clerkId: null, email: null };
  }

  const email =
    clerkUser.emailAddresses?.[0]?.emailAddress?.toLowerCase() || null;

  const adminEmails = parseCsvEnv(process.env.ADMIN_EMAILS);
  const adminClerkIds = parseCsvEnv(process.env.ADMIN_CLERK_IDS);

  if (
    (email && adminEmails.has(email)) ||
    adminClerkIds.has(clerkUser.id.toLowerCase()) ||
    (clerkUser.publicMetadata as any)?.role === "admin"
  ) {
    return { isAdmin: true, clerkId: clerkUser.id, email };
  }

  await mongooseConnect();
  const dbUser: any = await User.findOne({ clerkId: clerkUser.id })
    .select("isAdmin")
    .lean();

  return {
    isAdmin: Boolean(dbUser?.isAdmin),
    clerkId: clerkUser.id,
    email,
  };
}

export async function requireAdmin() {
  const result = await checkIsAdmin();
  if (!result.isAdmin) {
    throw new Error("Forbidden: Admin access required");
  }
  return result;
}
