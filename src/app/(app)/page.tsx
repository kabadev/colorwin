import BetComponent from "@/components/BetComponent";
import Hero from "@/components/Hero";
import History from "@/components/History";
import Result from "@/components/Result";
import UserWin from "@/components/UserWin";

export default function Home() {
  return (
    <main className="w-full">
      <Hero />

      <div className="p-2 sm:p-4 md:px-10 flex items-center justify-between">
        <div className="relative w-full -mt-16 rounded-2xl bg-white/80 backdrop-blur-md border border-white/70 shadow-md p-4 md:p-6">
          <Result />

          <div className="flex items-start gap-6 max-md:flex-col max-md:mt-16">
            <div className="w-full md:w-[30%] bg-white rounded-xl border border-gray-200/80 shadow-sm p-4">
              <BetComponent />
            </div>

            <div className="w-full md:w-[70%] md:mt-16 space-y-6">
              <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-4">
                <History />
              </div>
              <div className="md:hidden bg-white rounded-xl border border-gray-200/80 shadow-sm p-4">
                <UserWin />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
