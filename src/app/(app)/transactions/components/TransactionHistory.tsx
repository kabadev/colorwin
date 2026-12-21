"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTransactionHistory } from "@/actions/userActions";
import { formatDate, formatTime, formatAmount } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface Transaction {
  _id: string;
  userId: string;
  transactionId?: string;
  externalId?: string;
  type: "recharge" | "withdraw";
  status?:
    | "pending"
    | "processing"
    | "completed"
    | "failed"
    | "expired"
    | "cancelled";
  failureReason?: string;
  amount: number;
  mobile?: string;
  createdAt: string;
}

const TransactionHistory = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const data = await getTransactionHistory(currentPage);
      if (data) {
        setTransactions(data.transactions || []);
        setTotalPages(Math.max(1, data.totalPages || 1));
        setTotalTransactions(data.totalTransactions || 0);
      }
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [currentPage]);

  const startIndex = totalTransactions === 0 ? 0 : (currentPage - 1) * 10 + 1;
  const endIndex = Math.min(currentPage * 10, totalTransactions);

  return (
    <div className="space-y-4 mt-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="md:text-xl text-lg font-bold">Transactions</h2>
        <div className="flex items-center gap-2">
          <Link href={"/recharge"}>
            <Button>Recharge</Button>
          </Link>
          <Link href={"/withdraw"}>
            <Button variant={"outline"}>Withdraw</Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <TransactionsSkeleton />
      ) : transactions.length === 0 ? (
        <div className="rounded-xl bg-gray-100 p-8 text-center text-sm text-gray-500">
          No transactions yet.
        </div>
      ) : (
        <div className="w-full space-y-2.5">
          {transactions.map((transaction) => (
            <Link
              key={transaction._id}
              href={`/transactions/${transaction._id}`}
              className="block rounded-xl bg-gray-100/80 hover:bg-gray-100 transition-colors relative px-4 py-3.5 overflow-hidden"
            >
              <div
                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                  transaction.type === "recharge"
                    ? "bg-green-500"
                    : "bg-blue-500"
                }`}
              />
              <div className="flex items-center justify-between gap-2 pl-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={
                        transaction.type === "recharge" ? "outline" : "default"
                      }
                      className="capitalize"
                    >
                      {transaction.type}
                    </Badge>
                    {transaction.status && (
                      <Badge
                        variant={
                          transaction.status === "completed"
                            ? "secondary"
                            : transaction.status === "failed" ||
                                transaction.status === "expired" ||
                                transaction.status === "cancelled"
                              ? "destructive"
                              : "outline"
                        }
                        className={`capitalize text-xs ${
                          transaction.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : ""
                        }`}
                      >
                        {transaction.status}
                      </Badge>
                    )}
                  </div>
                  <h3
                    className={`font-bold text-base ${
                      transaction.type === "recharge"
                        ? "text-green-600"
                        : "text-blue-600"
                    }`}
                  >
                    {transaction.type === "recharge" ? "+" : "-"}{" "}
                    {formatAmount(transaction.amount)}
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-right">
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {formatDate(transaction.createdAt)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatTime(transaction.createdAt)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex mb-2 border-t pt-4 w-full items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {isLoading ? (
            <span>Loading...</span>
          ) : (
            <span>
              Showing {startIndex}-{endIndex} of {totalTransactions}
            </span>
          )}
        </div>
        <div className="flex gap-4 items-center">
          <Button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1 || isLoading}
            size="icon"
            variant="outline"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm">
            {currentPage} / {totalPages}
          </span>
          <Button
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages || isLoading}
            size="icon"
            variant="outline"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const TransactionsSkeleton = () => (
  <div className="space-y-2">
    {[...Array(6)].map((_, i) => (
      <div key={i} className="rounded-xl bg-gray-100 p-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-6 w-28" />
          <div>
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default TransactionHistory;
