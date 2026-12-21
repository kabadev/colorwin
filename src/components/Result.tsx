"use client";
import { useGameContext } from "@/context/gameContext";
import React from "react";
import { Skeleton } from "./ui/skeleton";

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

const Result = () => {
  const { isLoading, gameResult } = useGameContext();

  //   violet red,violet
  return (
    <div className="absolute bg-white/85 backdrop-blur-md border border-white/70 shadow-lg -mt-16 md:w-60 w-40 rounded-xl min-h-20 right-4">
      {isLoading ? (
        <div className="p-4">
          <Skeleton className="h-4 w-[100px] mt-1" />

          <div className="flex items-center justify-between mt-2 ">
            <Skeleton className="w-7 h-12 " />

            <div className="flex items-center justify-center flex-col rounded-sm ">
              <Skeleton className="md:w-7 md:h-7 w-5 h-5 rounded-full mb-3 " />
              <Skeleton className="w-7 h-2 " />
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <h3>Result</h3>

          <div className="flex items-center justify-between mt-2 ">
            <div
              className={`flex items-center justify-center md:-10 md:h-10 w-7 h-7  rounded-sm border ${
                gameResult && gameResult.unit !== undefined && gameResult.unit !== null
                  ? numberClasses[gameResult.unit.toString() as keyof typeof numberClasses]
                  : "bg-gray-400"
              }`}
            >
              <h2 className="text-md font-bold text-white">
                {gameResult?.unit !== undefined && gameResult?.unit !== null ? gameResult.unit : "-"}
              </h2>
            </div>

            <div className="flex items-center justify-center flex-col rounded-sm ">
              <div className="">
                {gameResult?.color === "green" && (
                  <>
                    <div className="md:w-7 md:h-7 w-5 h-5 bg-green-500 rounded-full"></div>
                    <p>Green</p>
                  </>
                )}
                {gameResult?.color === "red" && (
                  <>
                    <div className="md:w-7 md:h-7 w-5 h-5 bg-red-500 rounded-full"></div>
                    <p>Red</p>
                  </>
                )}
                {gameResult?.color === "red,violet" && (
                  <>
                    <div className="flex gap-2">
                      <div className="md:w-7 md:h-7 w-5 h-5 bg-red-500 rounded-full"></div>
                      <div className="md:w-7 md:h-7 w-5 h-5 bg-violet-500 rounded-full"></div>
                    </div>
                    <p>Red Violet</p>
                  </>
                )}
                {gameResult?.color === "green,violet" && (
                  <>
                    <div className="flex gap-2">
                      <div className="md:w-7 md:h-7 w-5 h-5 bg-green-500 rounded-full"></div>
                      <div className="md:w-7 md:h-7 w-5 h-5 bg-violet-500 rounded-full"></div>
                    </div>
                    <p>Green Violet</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Result;
