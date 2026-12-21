"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useGameContext } from "@/context/gameContext";
import { addContract } from "@/actions/gameAction";
import { useUserContext } from "@/context/userContext";
import { CheckCheck, CheckCheckIcon, CheckCircle } from "lucide-react";

interface BetDialogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBet: string;
  isColor: boolean;
}

const CONTRACT_AMOUNTS = [5, 10, 50, 100, 200];

const colorClasses = {
  Green: "bg-green-500 hover:bg-green-800",
  Red: "bg-red-500 hover:bg-red-800",
  Violet: "bg-violet-500 hover:bg-violet-800",
} as const;

const numberClasses = {
  "0": "bg-gradient-to-br from-violet-500 to-green-600 hover:bg-green-800",
  "1": "bg-red-500 hover:bg-red-800",
  "2": "bg-green-500 hover:bg-green-800",
  "3": "bg-red-500 hover:bg-red-800",
  "4": "bg-green-500 hover:bg-green-800",
  "5": "bg-gradient-to-br from-violet-600 to-red-600 hover:bg-red-800",
  "6": "bg-green-500 hover:bg-green-800",
  "7": "bg-red-500 hover:bg-red-800",
  "8": "bg-green-500 hover:bg-green-800",
  "9": "bg-red-500 hover:bg-green-800",
} as const;

export function BetDialog({
  isOpen,
  onClose,
  selectedBet,
  isColor,
}: BetDialogProps) {
  const { newGame } = useGameContext();
  const { fetchUserDetails } = useUserContext();
  const [amount, setAmount] = React.useState(CONTRACT_AMOUNTS[0]);
  const [quantity, setQuantity] = React.useState(1);
  const [agreed, setAgreed] = React.useState(false);
  const [error, setError] = React.useState<any>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSubmited, setIsSubmited] = React.useState(false);
  const handleIncrement = () => {
    setQuantity((prev) => prev + 1);
  };

  const handleDecrement = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleConfirm = async () => {
    if (!agreed) return;

    try {
      setIsLoading(true);
      const betData: any = {
        gameId: newGame?._id,
        selected: selectedBet,
        isColor: isColor,
        amount: amount * quantity,
      };
      const res = await addContract(betData);
      if (res?.success) {
        await fetchUserDetails();
        setIsLoading(false);
        setIsSubmited(true);
      } else {
        setError(res?.message);
        setIsLoading(false);
      }
    } catch (error) {
      setIsLoading(false);
      setError(error);
    }
  };

  const handleClose = () => {
    onClose();
    setIsSubmited(false);
    setError("");
    setAmount(CONTRACT_AMOUNTS[0]);
    setQuantity(1);
    setAgreed(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[calc(100%-2rem)] sm:w-full sm:max-w-md rounded-3xl bg-white/80 backdrop-blur-2xl border border-white/60 shadow-[0_20px_60px_rgba(0,0,0,0.2)] p-0 overflow-hidden">
        {isSubmited ? (
          <div className="h-80 flex flex-col items-center justify-between p-4">
            <h2 className="text-xl font-bold">
              Your Contract Submited Successfully
            </h2>
            <CheckCircle className="text-green-500 w-16 h-16" />

            <div className="">
              <Button
                variant="default"
                className="flex-1"
                onClick={handleClose}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader
              className={`p-4 ${
                isColor
                  ? colorClasses[selectedBet as keyof typeof colorClasses]
                  : numberClasses[selectedBet as keyof typeof numberClasses]
              }`}
            >
              <DialogTitle className="text-white text-center">
                Join {selectedBet}
              </DialogTitle>
            </DialogHeader>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-center">
                  {" "}
                  {error && <span className="text-red-400">{error}</span>}
                </div>
                <div>
                  <label className="text-sm text-gray-600">
                    Contract Money
                  </label>
                  <div className="flex gap-2 mt-2">
                    {CONTRACT_AMOUNTS.map((value) => (
                      <Button
                        key={value}
                        onClick={() => setAmount(value)}
                        className={cn(
                          "flex-1 py-2 px-4 text-sm rounded border transition-colors",
                          amount === value
                            ? "border-violet-600 bg-violet-50 text-violet-600"
                            : "border-gray-200 hover:border-violet-600"
                        )}
                      >
                        {value}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm text-gray-600">Number</label>
                  <div className="flex items-center mt-2 border rounded-md">
                    <Button
                      onClick={handleDecrement}
                      className="px-4 py-2 text-lg border-r "
                    >
                      -
                    </Button>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(Math.max(1, parseInt(e.target.value) || 1))
                      }
                      className="w-full p-2 text-center focus:outline-none"
                    />
                    <Button
                      onClick={handleIncrement}
                      className="px-4 py-2 text-lg border-l "
                    >
                      +
                    </Button>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/70 backdrop-blur-md p-3.5 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">
                    Total Contract Money
                  </span>
                  <span className="text-2xl font-extrabold text-primary">
                    SLE {(amount * quantity).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="agree"
                    checked={agreed}
                    onCheckedChange={(checked) => setAgreed(checked === true)}
                  />
                  <label htmlFor="agree" className="text-sm">
                    I agree to{" "}
                    <Link
                      href="/rules"
                      onClick={handleClose}
                      className="text-primary font-semibold underline hover:opacity-80"
                    >
                      GAME RULES
                    </Link>
                  </label>
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <Button variant="outline" className="flex-1" onClick={onClose}>
                  CLOSE
                </Button>
                <Button
                  className="flex-1 bg-primary hover:bg-primary/80"
                  disabled={!agreed || isLoading}
                  onClick={handleConfirm}
                >
                  {isLoading ? "CONFIRMING...." : "CONFIRM"}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
