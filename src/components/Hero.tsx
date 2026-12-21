"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import React, { useEffect } from "react";
import CountDown from "./CountDown";
import { useUserContext } from "@/context/userContext";
import { Skeleton } from "./ui/skeleton";
import { useGameContext } from "@/context/gameContext";
import CurrencyFormater from "./cwinui/CurrencyFormater";

const Hero = () => {
  const { currentUserDetail, fetchUserDetails, isLoading } = useUserContext();
  const { countdown } = useGameContext();
  useEffect(() => {
    if (countdown === 0) {
      fetchUserDetails();
    }
  }, [countdown]);

  return (
    <div className="h-[200px] md:h-[250px] flex justify-between items-start bg-primary gap-4 w-full  rounded-b-2xl p-3 md:p-10  ">
      <div>
        <div className="flex flex-col justify-center">
          <div className="flex gap-1 items-end">
            {isLoading ? (
              <h2 className="md:text-3xl text-xl flex gap-2 items-center font-black text-white">
                SLE
                <Skeleton className="h-7 w-[100px]" />
              </h2>
            ) : (
              <h2 className="md:text-3xl text-xl font-black text-white">
                SLE{" "}
                <CurrencyFormater
                  value={currentUserDetail?.balance!}
                  className=""
                />
              </h2>
            )}
          </div>
          <h2 className="text-lg text-slate-200">Balance</h2>
          <div className="md:hhidden flex flex-col justify-center ">
            <div className="flex gap-2 mt-2">
              <Link href={"/recharge"}>
                <Button
                  variant={"secondary"}
                  className="max-md:p-2 max-md:text-[12px]"
                >
                  Recharge
                </Button>
              </Link>
              <Link href="/rules">
                <Button
                  variant={"outline"}
                  className="bg-transparent text-white max-md:p-2 max-md:text-[12px]"
                >
                  Read Rules
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
      <CountDown />
      <div className="max-md:hidden flex flex-col justify-center ">
        <div className="flex gap-2 mt-2">
          {/* <Link href={"#"}>
            <Button
              variant={"secondary"}
              className="max-md:p-2 max-md:text-[12px]"
            >
              Recharge
            </Button>
          </Link> */}
          <Link href="/rules">
            <Button
              variant={"outline"}
              className="bg-transparent text-white max-md:p-2 max-md:text-[12px]"
            >
              Read Rules
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Hero;
