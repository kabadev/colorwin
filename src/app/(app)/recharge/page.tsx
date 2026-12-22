"use client";

import { Button } from "@/components/ui/button";
import { useUserContext } from "@/context/userContext";
import { getPublicFeeSettings } from "@/actions/userActions";
import { formatAmount } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

const Recharge = () => {
  const router = useRouter();
  const { currentUserDetail } = useUserContext();
  const [amount, setAmount] = useState<number | string>(10);
  const [error, setError] = useState("");

  const amounts = [10, 20, 50, 100, 200, 500];
  const [loading, setLoading] = useState(false);
  const [payinFeePercent, setPayinFeePercent] = useState<number>(1.5);

  useEffect(() => {
    getPublicFeeSettings().then((s) => {
      if (typeof s?.payinFeePercent === "number") {
        setPayinFeePercent(s.payinFeePercent);
      }
    });
  }, []);

  const numericAmount =
    typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const calculatedFee =
    Math.round(numericAmount * (payinFeePercent / 100) * 100) / 100;
  const totalPayable = Math.round((numericAmount + calculatedFee) * 100) / 100;

  useEffect(() => {
    if (typeof amount === "number" && amount < 10) {
      setError("10 is the minimum amount to recharge");
    } else {
      setError("");
    }
  }, [amount]);

  const handleInputChange = (value: string) => {
    const numericValue = parseFloat(value.replace(/,/g, ""));
    if (!isNaN(numericValue)) {
      setAmount(numericValue);
    } else {
      setAmount("");
    }
  };

  const handleBuy = async () => {
    if (typeof amount !== "number" || amount < 10) {
      setError("10 is the minimum amount to recharge");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/payments/payment-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: [currentUserDetail?.firstName, currentUserDetail?.lastName]
            .filter(Boolean)
            .join(" "),
          amount: amount,
        }),
      });

      const data = await response.json();
      if (response.ok && data.paymentCode) {
        router.push(`/payment/${data.paymentCode.id}`);
      } else {
        setError(data.message || data.error || "Failed to create payment code");
      }
    } catch (error) {
      console.error("Error creating payment code:", error);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="w-full py-4 px-2 sm:px-4">
      <div className="flex items-center justify-center">
        <div className="w-full md:w-[60%] max-w-2xl bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden pb-6">
          <div className="flex items-center h-14 bg-primary">
            <Link href={"/"}>
              <Button className="hover:opacity-70">
                <ArrowLeft />
              </Button>
            </Link>
            <h2 className="text-white font-bold text-md">Recharge</h2>
          </div>
          <div className="p-4 space-y-6">
            <div className="bg-primary p-4 flex items-center justify-center flex-col min-h-[150px] rounded-lg">
              <p className="text-white">Recharge Amount</p>
              <h1 className="text-3xl md:text-5xl font-black text-white">
                SLE {typeof amount === "number" ? amount.toLocaleString() : "0"}
              </h1>
            </div>
            <div className="bg-white">
              <p className="mb-1 text-sm font-medium">Enter amount</p>
              <div className="border flex items-center gap-2 p-2 h-16 rounded-md">
                <p className="font-bold text-3xl md:text-5xl text-muted-foreground font-mono">
                  SLE
                </p>
                <input
                  className="bg-transparent outline-none border-none w-full font-bold text-3xl md:text-5xl"
                  type="text"
                  placeholder="0"
                  onChange={(e) => handleInputChange(e.target.value)}
                  value={
                    typeof amount === "number" ? amount.toLocaleString() : ""
                  }
                />
              </div>
              {error && (
                <span className="text-red-500 text-sm mt-1 block">{error}</span>
              )}
            </div>
            <div className="space-y-3">
              <p className="text-sm font-medium">Select recharge amount</p>
              <div className="grid grid-cols-3 gap-3">
                {amounts.map((amt) => (
                  <Button
                    key={amt}
                    onClick={() => setAmount(amt)}
                    variant={amount === amt ? "default" : "outline"}
                    className="h-14 text-lg font-semibold"
                  >
                    {amt}
                  </Button>
                ))}
              </div>
            </div>

            {numericAmount > 0 && payinFeePercent > 0 && (
              <div className="rounded-xl bg-gray-100 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-gray-600">
                  <span>Wallet Credit</span>
                  <span className="font-semibold text-gray-900">
                    {formatAmount(numericAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-600">
                  <span>Processing Fee ({payinFeePercent}%)</span>
                  <span className="font-semibold text-amber-700">
                    + {formatAmount(calculatedFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                  <span className="font-bold text-gray-900">Total to Pay</span>
                  <span className="text-lg font-extrabold text-primary">
                    {formatAmount(totalPayable)}
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end">
              <Button
                className="max-md:w-full h-12 text-base font-bold"
                disabled={!!error || loading}
                onClick={handleBuy}
              >
                {loading ? "Generating Code..." : "Recharge Now"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Recharge;
