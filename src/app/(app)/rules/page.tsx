import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

export default function RulesPage() {
  return (
    <main className="w-full py-4 px-2 sm:px-4">
      <div className="flex items-center justify-center">
        <div className="w-full md:w-[60%] max-w-2xl bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden pb-6">
          <div className="flex items-center h-14 bg-primary">
            <Link href="/">
              <Button className="hover:opacity-70">
                <ArrowLeft />
              </Button>
            </Link>
            <h2 className="text-white font-bold text-md">Game Rules</h2>
          </div>

          <div className="p-5 space-y-6 text-sm text-gray-700 leading-relaxed">
            <section className="space-y-2">
              <h3 className="text-base font-bold text-gray-900">
                1. How Each Round Works
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  Each round lasts <strong>3 minutes</strong>.
                </li>
                <li>
                  You have <strong>2 minutes 30 seconds</strong> to place a
                  contract on a color or number.
                </li>
                <li>
                  During the final <strong>30 seconds</strong>, betting is
                  locked while the round prepares to draw the winning result.
                </li>
                <li>
                  Each player may place <strong>one contract per round</strong>.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-base font-bold text-gray-900">
                2. Platform Fee
              </h3>
              <p>
                A <strong>5% service fee</strong> is deducted from each contract
                stake. Your net contract amount (<strong>95%</strong> of your
                stake) is used to calculate winnings. For example, on a{" "}
                <strong>SLE 100</strong> stake, the fee is{" "}
                <strong>SLE 5</strong> and your active contract amount is{" "}
                <strong>SLE 95</strong>.
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-base font-bold text-gray-900">
                3. Colors, Numbers & Payout Multipliers
              </h3>
              <div className="space-y-2.5">
                <div className="rounded-xl bg-gray-100 p-3.5">
                  <p className="font-semibold text-green-700">Join Green</p>
                  <p className="mt-1">
                    Wins on numbers <strong>2, 4, 6, 8</strong> at{" "}
                    <strong>2x</strong> net stake. If the result is{" "}
                    <strong>0</strong> (Green + Violet), you receive{" "}
                    <strong>1.5x</strong> net stake.
                  </p>
                </div>

                <div className="rounded-xl bg-gray-100 p-3.5">
                  <p className="font-semibold text-red-600">Join Red</p>
                  <p className="mt-1">
                    Wins on numbers <strong>1, 3, 7, 9</strong> at{" "}
                    <strong>2x</strong> net stake. If the result is{" "}
                    <strong>5</strong> (Red + Violet), you receive{" "}
                    <strong>1.5x</strong> net stake.
                  </p>
                </div>

                <div className="rounded-xl bg-gray-100 p-3.5">
                  <p className="font-semibold text-violet-700">Join Violet</p>
                  <p className="mt-1">
                    Wins on numbers <strong>0</strong> or <strong>5</strong> at{" "}
                    <strong>4.5x</strong> net stake.
                  </p>
                </div>

                <div className="rounded-xl bg-gray-100 p-3.5">
                  <p className="font-semibold text-gray-900">
                    Select a Number (0 – 9)
                  </p>
                  <p className="mt-1">
                    If the exact winning number matches your chosen digit, you
                    win <strong>10x</strong> your net stake.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-base font-bold text-gray-900">
                4. Deposits & Withdrawals
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Minimum Recharge:</strong> SLE 10 via Monime USSD
                  payment code. Your wallet updates automatically once payment
                  is confirmed.
                </li>
                <li>
                  <strong>Minimum Withdrawal:</strong> SLE 100 directly to a
                  verified Orange Money or AfriMoney account.
                </li>
                <li>
                  If a mobile money payout fails, the deducted amount is
                  automatically refunded to your Color Win wallet.
                </li>
              </ul>
            </section>

            <div className="pt-2 border-t flex items-center justify-between text-xs text-gray-500">
              <span>Please play responsibly.</span>
              <Link
                href="/terms"
                className="text-primary font-semibold underline"
              >
                Read Terms & Conditions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
