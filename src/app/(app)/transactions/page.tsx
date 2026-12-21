"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";
import TransactionHistory from "./components/TransactionHistory";

const fetchTransactions = async (page: number) => {
  // In a real application, you would fetch data from your API here
  return {
    transactions: [
      {
        _id: "1",
        transactionId: "TRX001",
        amount: 100,
        mobile: "1234567890",
        type: "recharge",
        createdAt: "2023-06-01T00:00:00.000Z",
        userId: "USER001",
      },
      {
        _id: "2",
        transactionId: "TRX002",
        amount: 50,
        mobile: "9876543210",
        type: "withdraw",
        createdAt: "2023-06-02T00:00:00.000Z",
        userId: "USER002",
      },
      // Add more mock transactions as needed
    ],
    totalPages: 5,
  };
};

const TransactionPage = () => {
  const [transactions, setTransactions] = useState<any>([]);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    const loadTransactions = async () => {
      const { transactions, totalPages } = await fetchTransactions(1);
      setTransactions(transactions);
      setTotalPages(totalPages);
    };

    loadTransactions();
  }, []);
  return (
    <main className="w-full py-4 px-2 sm:px-4">
      <div className="flex items-center justify-center">
        <div className="w-full md:w-[60%] max-w-2xl bg-white/90 backdrop-blur-md border border-white/70 rounded-2xl shadow-md overflow-hidden pb-6">
          <div className="flex items-center h-14 bg-primary">
            <Link href={"/"}>
              <Button className="hover:opacity-70">
                <ArrowLeft />
              </Button>
            </Link>
            <h2 className="text-white font-bold text-md">Transactions</h2>
          </div>
          <TransactionHistory />
        </div>
      </div>
    </main>
  );
};

export default TransactionPage;
