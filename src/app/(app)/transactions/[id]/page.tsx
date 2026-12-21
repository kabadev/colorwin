import Link from "next/link";
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getTransactionById } from "@/actions/userActions";
import { formatAmount, formatDate, formatTime } from "@/lib/utils";

const providerLabels: Record<string, string> = {
  m17: "Orange Money",
  m18: "Afri Money",
};

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const transaction = await getTransactionById(id);

  if (!transaction) {
    return (
      <main className="w-full py-4 px-2 sm:px-4">
        <div className="flex items-center justify-center">
          <div className="w-full md:w-[60%] max-w-2xl bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden pb-8">
            <div className="flex items-center h-14 bg-primary">
              <Link href="/transactions">
                <Button className="hover:opacity-70">
                  <ArrowLeft />
                </Button>
              </Link>
              <h2 className="text-white font-bold text-md">
                Transaction Details
              </h2>
            </div>
            <div className="p-8 text-center space-y-4">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
              <p className="text-gray-700 font-medium">
                Transaction not found or you don&apos;t have access to view it.
              </p>
              <Link href="/transactions">
                <Button>Back to Transactions</Button>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isRecharge = transaction.type === "recharge";
  const status = transaction.status || "completed";

  return (
    <main className="w-full py-4 px-2 sm:px-4">
      <div className="flex items-center justify-center">
        <div className="w-full md:w-[60%] max-w-2xl bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden pb-6">
          <div className="flex items-center h-14 bg-primary">
            <Link href="/transactions">
              <Button className="hover:opacity-70">
                <ArrowLeft />
              </Button>
            </Link>
            <h2 className="text-white font-bold text-md">
              Transaction Details
            </h2>
          </div>

          <div className="p-5 space-y-6">
            {/* Hero Receipt Amount */}
            <div className="rounded-2xl bg-gray-100 p-6 flex flex-col items-center text-center space-y-2">
              <div
                className={`h-14 w-14 rounded-full flex items-center justify-center ${
                  isRecharge
                    ? "bg-green-100 text-green-600"
                    : "bg-blue-100 text-blue-600"
                }`}
              >
                {isRecharge ? (
                  <ArrowDownLeft className="h-7 w-7" />
                ) : (
                  <ArrowUpRight className="h-7 w-7" />
                )}
              </div>
              <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">
                {isRecharge ? "Wallet Recharge" : "Wallet Withdrawal"}
              </p>
              <h1
                className={`text-3xl sm:text-4xl font-extrabold ${
                  isRecharge ? "text-green-600" : "text-blue-600"
                }`}
              >
                {isRecharge ? "+" : "-"} {formatAmount(transaction.amount)}
              </h1>
              <Badge
                variant={
                  status === "completed"
                    ? "secondary"
                    : status === "failed" ||
                        status === "expired" ||
                        status === "cancelled"
                      ? "destructive"
                      : "outline"
                }
                className={`capitalize ${
                  status === "completed" ? "bg-green-100 text-green-700" : ""
                }`}
              >
                {status}
              </Badge>
            </div>

            {/* Detail Rows */}
            <div className="rounded-2xl bg-gray-100/70 p-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                <span className="text-gray-500">Transaction ID</span>
                <span className="font-mono text-xs text-gray-900 break-all text-right">
                  {transaction._id}
                </span>
              </div>

              {transaction.externalId && (
                <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                  <span className="text-gray-500">Monime Reference</span>
                  <span className="font-mono text-xs text-gray-900 break-all text-right">
                    {transaction.externalId}
                  </span>
                </div>
              )}

              {transaction.transactionReference && (
                <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                  <span className="text-gray-500">Provider Reference</span>
                  <span className="font-mono text-xs text-gray-900 break-all text-right">
                    {transaction.transactionReference}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                <span className="text-gray-500">Type</span>
                <span className="font-semibold capitalize text-gray-900">
                  {transaction.type}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                <span className="text-gray-500">Currency</span>
                <span className="font-semibold text-gray-900">SLE</span>
              </div>

              {typeof transaction.fee === "number" && transaction.fee > 0 && (
                <>
                  <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                    <span className="text-gray-500">Processing Fee</span>
                    <span className="font-semibold text-red-600">
                      - {formatAmount(transaction.fee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                    <span className="text-gray-500">Net Amount Sent</span>
                    <span className="font-bold text-gray-900">
                      {formatAmount(
                        typeof transaction.netAmount === "number"
                          ? transaction.netAmount
                          : Math.max(0, transaction.amount - transaction.fee)
                      )}
                    </span>
                  </div>
                </>
              )}

              {transaction.provider && (
                <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                  <span className="text-gray-500">Provider</span>
                  <span className="font-semibold text-gray-900">
                    {providerLabels[transaction.provider] ||
                      transaction.provider}
                  </span>
                </div>
              )}

              {transaction.mobile && (
                <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                  <span className="text-gray-500">Mobile Number</span>
                  <span className="font-semibold text-gray-900">
                    +232 {transaction.mobile}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-2.5">
                <span className="text-gray-500">Date</span>
                <span className="font-medium text-gray-900">
                  {formatDate(transaction.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-gray-500">Time</span>
                <span className="font-medium text-gray-900">
                  {formatTime(transaction.createdAt)}
                </span>
              </div>

              {transaction.failureReason && (
                <div className="mt-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                  <strong>Failure Reason:</strong> {transaction.failureReason}
                  {transaction.refunded &&
                    " (Your wallet balance was automatically refunded.)"}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Link href="/transactions" className="w-full">
                <Button variant="outline" className="w-full">
                  Back to Transactions
                </Button>
              </Link>
              {isRecharge &&
                status === "pending" &&
                transaction.externalId && (
                  <Link
                    href={`/payment/${transaction.externalId}`}
                    className="w-full"
                  >
                    <Button className="w-full">Complete Payment</Button>
                  </Link>
                )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
