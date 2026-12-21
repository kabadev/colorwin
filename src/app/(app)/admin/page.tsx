import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkIsAdmin } from "@/lib/adminAuth";
import AdminDashboard from "./components/AdminDashboard";

export default async function AdminPage() {
  const { isAdmin, email } = await checkIsAdmin();

  if (!isAdmin) {
    return (
      <main className="w-full py-10 px-3 sm:px-6">
        <div className="max-w-lg mx-auto rounded-3xl bg-white/75 backdrop-blur-xl p-8 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Admin Access Required
          </h1>
          <p className="text-sm text-gray-600">
            Your account{email ? ` (${email})` : ""} does not have administrator
            privileges. Add your email to{" "}
            <code className="px-1.5 py-0.5 rounded bg-gray-200 text-xs font-mono">
              ADMIN_EMAILS
            </code>{" "}
            in your environment variables to unlock the Admin Panel.
          </p>
          <Link href="/">
            <Button className="mt-2 gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  return <AdminDashboard adminEmail={email || ""} />;
}
