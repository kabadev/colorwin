"use client";

import { useState, useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTransactionHistory } from "@/actions/userActions";
import { formatDate, formatTime, formatAmount } from "@/lib/utils";
// import TransactionDetails from "./TransactionDetails";
import { Badge } from "@/components/ui/badge";
import TransactionDetails from "./TransactionDetails";
import Link from "next/link";

interface Transaction {
  _id: string;
  userId: string;
  transactionId?: string;
  externalId?: string;
  type: "recharge" | "withdraw";
  status?: "pending" | "processing" | "completed" | "failed" | "expired" | "cancelled";
  failureReason?: string;
  amount: number;
  mobile: string;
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
        setTransactions(data.transactions);
        setTotalPages(data.totalPages);
        setTotalTransactions(data.totalTransactions);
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

  const startIndex = (currentPage - 1) * 10 + 1;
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
      ) : (
        <Accordion type="single" collapsible className="w-full space-y-2">
          {transactions.map((transaction) => (
            <AccordionItem
              key={transaction._id}
              value={transaction._id}
              className="border bg-background rounded-md relative px-4 py-2"
            >
              <AccordionTrigger>
                <div className="w-full">
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1 rounded-l ${
                      transaction.type === "recharge"
                        ? "bg-green-500"
                        : "bg-blue-500"
                    }`}
                  ></div>
                  <div className="flex gap-2 justify-between w-full pr-6 pl-2">
                    <div className="flex gap-2 items-center">
                      <Badge
                        variant={
                          transaction.type === "recharge"
                            ? "outline"
                            : "default"
                        }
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
                          className="capitalize text-xs"
                        >
                          {transaction.status}
                        </Badge>
                      )}
                      <h3
                        className={
                          transaction.type === "recharge"
                            ? "text-green-600"
                            : "text-blue-600"
                        }
                      >
                        {formatAmount(transaction.amount)}
                      </h3>
                    </div>
                    <div>
                      <h2>{formatDate(transaction.createdAt)}</h2>
                      <p className="text-sm text-muted-foreground">
                        {formatTime(transaction.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="bg-accent p-4 mx-2 mt-2 rounded-md">
                <TransactionDetails transaction={transaction} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
      <div className="flex mb-20 border-t pt-4 w-full items-center justify-between">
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
    {[...Array(10)].map((_, i) => (
      <div key={i} className="border bg-background rounded-md p-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-6 w-24" />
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
