import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

export default function TermsPage() {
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
            <h2 className="text-white font-bold text-md">Terms & Conditions</h2>
          </div>

          <div className="p-5 space-y-5 text-sm text-gray-700 leading-relaxed">
            <p className="text-xs text-gray-500">
              By creating an account or playing on Color Win, you agree to the
              following Terms & Conditions.
            </p>

            <section className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                1. Eligibility
              </h3>
              <p>
                You must be at least <strong>18 years old</strong> and legally
                permitted to participate in online prediction games in your
                jurisdiction. By using Color Win, you confirm that all account
                information you provide is accurate.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                2. Account Security
              </h3>
              <p>
                You are responsible for keeping your login credentials secure.
                Each person is permitted to operate one account. Accounts found
                engaging in automated abuse, multi-account exploitation, or
                fraudulent activity may be suspended.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                3. Fair Play & Game Results
              </h3>
              <p>
                All round outcomes are generated server-side using
                cryptographically secure randomness. Once a round ends, results
                and settlements are final and recorded in your bet history.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                4. Deposits & Withdrawals
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  Deposits are processed via Monime USSD payment codes and
                  credited only after confirmed completion.
                </li>
                <li>
                  Withdrawals require a verified mobile money account (Orange
                  Money or AfriMoney). Please confirm the verified account
                  holder name before submitting a withdrawal.
                </li>
                <li>
                  Color Win is not responsible for funds sent to an incorrect
                  mobile money number confirmed by the user. If a payout fails
                  at the provider level, your wallet balance is automatically
                  refunded.
                </li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                5. Responsible Play
              </h3>
              <p>
                Color Win is intended for entertainment. Never wager money you
                cannot afford to lose. You may stop playing at any time and
                withdraw your available balance subject to the minimum
                withdrawal threshold.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                6. Changes to Terms
              </h3>
              <p>
                We may update these Terms & Conditions from time to time.
                Continued use of the platform after updates constitutes
                acceptance of the revised terms.
              </p>
            </section>

            <div className="pt-2 border-t flex items-center justify-between text-xs text-gray-500">
              <span>Color Win</span>
              <Link href="/rules" className="text-primary font-semibold underline">
                View Game Rules
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
