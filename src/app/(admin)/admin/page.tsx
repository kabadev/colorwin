import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkIsAdmin } from "@/lib/adminAuth";
import AdminShell from "./components/AdminShell";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { isAdmin, email } = await checkIsAdmin();
  const resolvedParams = await searchParams;

  if (!isAdmin) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white/75 backdrop-blur-2xl border border-white/70 shadow-[0_20px_60px_rgba(99,102,241,0.14)] p-8 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-[0_0_24px_rgba(239,68,68,0.25)]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Access Denied
          </h1>
          <p className="text-sm text-slate-600">
            You do not have permission to access this page.
          </p>
          <Link href="/">
            <Button className="mt-2 gap-2 rounded-xl">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <AdminShell
      adminEmail={email || ""}
      initialSection={resolvedParams?.section}
    />
  );
}
