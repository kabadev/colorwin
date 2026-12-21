import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkIsAdmin } from "@/lib/adminAuth";
import AdminShell from "./components/AdminShell";

export default async function AdminPage() {
  const { isAdmin, email } = await checkIsAdmin();

  if (!isAdmin) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-3xl bg-white/75 backdrop-blur-2xl border border-white/70 shadow-[0_20px_60px_rgba(99,102,241,0.14)] p-8 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-[0_0_24px_rgba(239,68,68,0.25)]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Admin Access Required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your account{email ? ` (${email})` : ""} does not have administrator
            privileges. Set{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-200/80 text-xs font-mono">
              {`{ "role": "admin" }`}
            </code>{" "}
            in Clerk <strong>Public Metadata</strong> (or add your email to{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-200/80 text-xs font-mono">
              ADMIN_EMAILS
            </code>
            ).
          </p>
          <Link href="/">
            <Button className="mt-2 gap-2 rounded-xl">
              <ArrowLeft className="h-4 w-4" />
              Back to Color Win
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  return <AdminShell adminEmail={email || ""} />;
}
