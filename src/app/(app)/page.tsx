import BetComponent from "@/components/BetComponent";
import Hero from "@/components/Hero";
import History from "@/components/History";
import Result from "@/components/Result";
import UserWin from "@/components/UserWin";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="h-[calc(100vh-70px)] overflow-y-scroll">
      <Hero />

      <div className="p-2 md:px-10 flex items-center justify-between ">
        <div className="bg-gradient-to-b from-white via-white to-transparent relative ss-h-[500px] w-full -mt-16 rounded-lg  p-5">
          <Result />

          <div className=" flex items-start gap-6  max-md:flex-col max-md:mt-16">
            <BetComponent />

            <div className="w-full md:w-[70%]  md:mt-16 ">
              <History />
              <div className="md:hidden mt-6">
                <UserWin />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
