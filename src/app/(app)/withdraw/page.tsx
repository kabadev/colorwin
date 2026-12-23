"use client";
import CurrencyFormater from "@/components/cwinui/CurrencyFormater";
import { Button } from "@/components/ui/button";
import { useUserContext } from "@/context/userContext";
import { ArrowLeft, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { getPublicFeeSettings } from "@/actions/userActions";
import { formatAmount } from "@/lib/utils";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface KycResult {
  accountId: string;
  holderName: string;
  accountName: string;
  providerId: string;
  providerName: string;
  providerType: string;
}

const Withdraw = () => {
  const router = useRouter();
  const { toast } = useToast();
  const { currentUserDetail, fetchUserDetails } = useUserContext();
  const [amount, setAmount] = useState<number | string>(100);
  const [mobile, setMobile] = useState<string>("");
  const [provider, setProvider] = useState<string>("m17");
  const [error, setError] = useState("");
  const [mobileEerror, setMobileError] = useState("");
  const [loading, setLoading] = useState(false);
  const [kycLoading, setKycLoading] = useState(false);
  const [kycData, setKycData] = useState<KycResult | null>(null);
  const [kycError, setKycError] = useState<string | null>(null);
  const [payoutFeePercent, setPayoutFeePercent] = useState<number>(2);

  useEffect(() => {
    getPublicFeeSettings().then((s) => {
      if (typeof s?.payoutFeePercent === "number") {
        setPayoutFeePercent(s.payoutFeePercent);
      }
    });
  }, []);

  const numericAmount = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const calculatedFee = Math.round(numericAmount * (payoutFeePercent / 100) * 100) / 100;
  const netReceiveAmount = Math.max(0, Math.round((numericAmount - calculatedFee) * 100) / 100);

  // Auto-verify mobile money account via Monime Provider KYC once 8 digits are entered
  useEffect(() => {
    const cleanMobile = mobile.replace(/-/g, "");
    if (!/^\d{8}$/.test(cleanMobile) || !provider) {
      setKycData(null);
      setKycError(null);
      setKycLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setKycLoading(true);
      setKycError(null);
      setKycData(null);
      try {
        const res = await fetch(
          `/api/payments/provider-kyc?provider=${encodeURIComponent(provider)}&mobile=${encodeURIComponent(cleanMobile)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (res.ok && data.success && data.kyc) {
          setKycData(data.kyc);
        } else {
          setKycError(
            data.message ||
              "Account not found. Please check the number and selected provider."
          );
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setKycError("Could not verify account right now. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setKycLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mobile, provider]);

  useEffect(() => {
    if (typeof amount === "number" && amount < 100) {
      setError("100 is the minimum amount to withdraw");
    } else if (currentUserDetail && typeof amount === "number" && amount > currentUserDetail.balance) {
      setError(`Insufficient balance. Your balance is ${currentUserDetail.balance} SLE.`);
    } else if (mobile.length > 0 && !/^\d{8}$/.test(mobile.replace(/-/g, ""))) {
      setMobileError("Mobile number must be exactly 8 digits.");
    } else {
      setError("");
      setMobileError("");
    }
  }, [amount, mobile, currentUserDetail]);

  const handleInputChange = (value: string) => {
    const numericValue = parseFloat(value.replace(/,/g, ""));
    if (!isNaN(numericValue)) {
      setAmount(numericValue);
    } else {
      setAmount("");
    }
  };

  const formatMobile = (value: string) => {
    // Remove non-numeric characters and ensure a max of 8 digits
    const cleaned = value.replace(/\D/g, "").slice(0, 8);
    if (cleaned.length > 5) {
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 5)}-${cleaned.slice(
        5
      )}`;
    } else if (cleaned.length > 2) {
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
    }
    return cleaned;
  };

  const handleMobileChange = (value: string) => {
    setMobile(formatMobile(value));
  };

  const handleWithdraw = async () => {
    let hasError = false;

    // Validate amount
    if (typeof amount !== "number" || amount < 100) {
      setError("100 is the minimum amount to withdraw");
      hasError = true;
    } else if (currentUserDetail && amount > currentUserDetail.balance) {
      setError(`Insufficient balance. Your balance is ${currentUserDetail.balance} SLE.`);
      hasError = true;
    } else {
      setError("");
    }

    // Validate mobile number
    const cleanMobile = mobile.replace(/-/g, "");
    if (cleanMobile.length === 0 || !/^\d{8}$/.test(cleanMobile)) {
      setMobileError("Mobile number must be exactly 8 digits.");
      hasError = true;
    } else {
      setMobileError("");
    }

    if (!provider) {
      setMobileError("Please select a provider.");
      hasError = true;
    }

    if (!kycData) {
      setKycError("Please verify your mobile money number before withdrawing.");
      hasError = true;
    }

    // Stop submission if there are errors
    if (hasError) return;

    setLoading(true);
    try {
      const response = await fetch("/api/payments/payout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amount,
          fullName: currentUserDetail?.firstName + " " + currentUserDetail?.lastName,
          mobile: cleanMobile,
          provider: provider,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        toast({
          title: data.requiresApproval
            ? "Withdrawal Pending Approval"
            : "Withdrawal Requested",
          description:
            data.message || `SLE ${amount} has been successfully requested.`,
        });
        await fetchUserDetails();
        router.push("/transactions");
      } else {
        toast({
          variant: "destructive",
          title: "Withdrawal Failed",
          description: data.error || data.message || "Could not process withdrawal.",
        });
      }
    } catch (error) {
      console.error("Error processing withdrawal:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred. Please try again later.",
      });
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
              <Button className="hover:opacity-70 bg-transparent shadow-none border-none p-4">
                <ArrowLeft />
              </Button>
            </Link>
            <h2 className="text-white font-bold text-md">Withdraw</h2>
          </div>
          <div className="p-4 space-y-6">
            <div className="bg-primary p-4 flex items-center justify-center flex-col min-h-[150px] rounded-lg">
              <p className="text-white">Withdraw Amount</p>
              <h1 className="text-3xl md:text-5xl font-black text-white">
                SLE {typeof amount === "number" ? amount.toLocaleString() : "0"}
              </h1>
            </div>
            <div className="bg-background">
              <p>Enter amount</p>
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
              {error && <span className="text-red-500 text-sm mt-1 block">{error}</span>}
            </div>

            <div>
              <p className="mb-2">Select Provider</p>
              <Select
                onValueChange={(value) => setProvider(value)}
                defaultValue={"m17"}
              >
                <SelectTrigger className="w-full p-7 text-md md:text-xl">
                  <SelectValue placeholder="Provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="m17" className="p-3">
                    <div className="flex items-center gap-2 cursor-pointer">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-orange-500 text-xs font-extrabold text-white">
                        OM
                      </div>
                      <p className="text-md md:text-xl font-bold">
                        Orange Money
                      </p>
                    </div>
                  </SelectItem>
                  <SelectItem value="m18" className="p-3">
                    <div className="flex items-center gap-2 cursor-pointer">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-purple-600 text-xs font-extrabold text-white">
                        AM
                      </div>
                      <p className="text-md md:text-xl font-bold">
                        Afri Money
                      </p>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="bg-background">
              <p>Enter Mobile Number</p>
              <div className="flex items-center gap-2 p-2 h-16 border rounded-md">
                <div className="flex items-center mr-3">
                  <Image
                    src={"/slflag.png"}
                    alt="SlFlag"
                    width={100}
                    height={80}
                    className="h-4 w-6 object-contain"
                  />
                  <p className="text-xl font-bold ml-1"> +232</p>
                </div>
                <Input
                  className="bg-transparent h-full bg-accents outline-none border-none w-full font-bold text-xl"
                  type="text"
                  placeholder="78-123-456"
                  onChange={(e) => handleMobileChange(e.target.value)}
                  value={mobile}
                />
              </div>
              {mobileEerror && (
                <span className="text-red-500 text-sm mt-1 block">{mobileEerror}</span>
              )}

              {kycLoading && (
                <div className="mt-3 flex items-center gap-2 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span>Verifying mobile money account...</span>
                </div>
              )}

              {!kycLoading && kycData && (
                <div className="mt-3 flex items-start gap-3 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      Verified Account{kycData.holderName ? `: ${kycData.holderName}` : ""}
                    </p>
                    <p className="text-xs text-green-700">
                      {kycData.providerName} • {kycData.accountId}
                    </p>
                  </div>
                </div>
              )}

              {!kycLoading && kycError && (
                <div className="mt-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  <span>{kycError}</span>
                </div>
              )}
            </div>

            {numericAmount > 0 && (
              <div className="rounded-xl bg-gray-100 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-gray-600">
                  <span>Withdrawal Amount</span>
                  <span className="font-semibold text-gray-900">
                    {formatAmount(numericAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-600">
                  <span>Processing Fee ({payoutFeePercent}%)</span>
                  <span className="font-semibold text-red-600">
                    - {formatAmount(calculatedFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                  <span className="font-bold text-gray-900">You Will Receive</span>
                  <span className="text-lg font-extrabold text-primary">
                    {formatAmount(netReceiveAmount)}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end max-md:justify-center">
              <Button
                className="max-md:w-full p-6 text-lg font-bold"
                disabled={!!error || !!mobileEerror || loading || kycLoading || !kycData}
                onClick={handleWithdraw}
              >
                {loading ? "Processing..." : "Withdraw Now"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Withdraw;
