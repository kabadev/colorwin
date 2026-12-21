"use client";

import { useState, useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getBetHistory } from "@/actions/userActions";
import { useGameContext } from "@/context/gameContext";

interface Bet {
  _id: string;
  userId: string;
  gameId: string;
  isColor: boolean;
  amount: number;
  initAmount: number;
  fee: number;
  selected: string;
  isWin: boolean;
  createdAt: any;
  resultColor: string;
  resultUnit: string;
  isSelectable?: boolean;
}

const UserWin = () => {
  const { roundVersion } = useGameContext();
  const [bets, setBets] = useState<Bet[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBets, setTotalBets] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBets = async (silent: boolean = false) => {
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const data = await getBetHistory(currentPage);
      if (data) {
        setBets(data.bets || []);
        setTotalPages(data.totalPages || 1);
        setTotalBets(data.totalBets || 0);
      }
    } catch (error) {
      console.error("Failed to fetch bets:", error);
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchBets(false);
  }, [currentPage]);

  useEffect(() => {
    if (roundVersion > 0) {
      fetchBets(true);
    }
  }, [roundVersion]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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

  const getColorClass = (color: string | undefined | null) => {
    if (!color) return "bg-gray-500";
    switch (color.toLowerCase()) {
      case "red":
        return "bg-red-500";
      case "green":
        return "bg-green-500";
      case "violet":
        return "bg-violet-500";
      case "red,violet":
        return "bg-gradient-to-br from-violet-600 to-red-600";
      case "green,violet":
        return "bg-gradient-to-br from-violet-600 to-green-600";
      default:
        return "bg-gray-500";
    }
  };

  const startIndex = (currentPage - 1) * 10 + 1;
  const endIndex = Math.min(currentPage * 10, totalBets);

  return (
    <div>
      <h2 className="text-md font-bold mb-2">Your Records</h2>
      {isLoading ? (
        <BetsSkeleton />
      ) : (
        <Accordion type="single" collapsible className="w-full mb-4 space-y-1">
          {bets.map((bet) => (
            <AccordionItem
              key={bet._id}
              value={bet._id}
              className="border bg-background rounded-md relative px-4 py-2"
            >
              <AccordionTrigger>
                <div className="w-full">
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-5 rounded-r ${
                      !bet.isSelectable
                        ? "bg-yellow-100"
                        : bet.isWin
                        ? "bg-green-200"
                        : "bg-red-200"
                    }`}
                  ></div>
                  <div className="flex gap-2 justify-between w-full pr-6 pl-2 ">
                    <div className="flex gap-1 items-center">
                      <div
                        className={`flex items-center justify-center md:w-10 md:h-10 w-5 h-5 ${
                          !bet.isColor
                            ? numberClasses[
                                bet.selected as keyof typeof numberClasses
                              ]
                            : getColorClass(bet.selected)
                        } rounded-sm border`}
                      >
                        <h2 className="text-md font-bold text-white">
                          {bet.isColor ? "" : bet.selected}
                        </h2>
                      </div>
                      <h3>
                        {bet.isColor ? bet.selected : `Number ${bet.selected}`}
                      </h3>
                    </div>
                    <div>
                      <h2>{formatDate(bet.createdAt)}</h2>
                      <p className="text-sm text-muted-foreground">
                        {formatTime(bet.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="bg-accent p-4 mx-2 mt-2 rounded-md flex max-md:flex-col gap-4">
                <div className="md:w-[70%] md:border-r">
                  <h2 className="mb-2 font-bold text-sm border-b mr-3">
                    Your Contract
                  </h2>
                  <div className="flex gap-4">
                    <h2 className="text-[12px] font-bold">Selected:</h2>
                    <div className="flex items-start gap-2">
                      <div
                        className={`w-3 h-3 self-end rounded-full ${
                          !bet.isColor
                            ? numberClasses[
                                bet.selected as keyof typeof numberClasses
                              ]
                            : getColorClass(bet.selected)
                        }`}
                      ></div>
                      <h2 className="text-[12px]">{bet.selected}</h2>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <h2 className="text-[12px] font-bold">Amount:</h2>
                    <h2 className="text-[12px]">SLE {bet.initAmount}</h2>
                  </div>
                  <div className="flex gap-4">
                    <h2 className="text-[12px] font-bold">Fee:</h2>
                    <h2 className="text-[12px]">SLE {bet.fee}</h2>
                  </div>
                  <div className="flex gap-2">
                    <h2 className="text-[12px] font-bold">Date:</h2>
                    <div className="flex gap-2">
                      <h2 className="text-[12px]">
                        {formatDate(bet.createdAt)}
                      </h2>
                      <p className="text-[12px] ">
                        {formatTime(bet.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <h2 className="text-[12px] font-bold">Status:</h2>
                    <h2
                      className={
                        !bet.isSelectable
                          ? "text-yellow-600 text-[12px]"
                          : bet.isWin
                          ? "text-green-500 text-[12px]"
                          : "text-red-500 text-[12px]"
                      }
                    >
                      {!bet.isSelectable ? "Pending" : bet.isWin ? "Win" : "Not Win"}
                    </h2>
                  </div>
                </div>
                <div className="md:w-1/2 ">
                  <h2 className="mb-2 font-bold border-b mr-3">Result</h2>
                  <div className="flex gap-2">
                    <h2 className="text-[12px] font-bold">Color:</h2>
                    <div className="flex gap-2">
                      <div
                        className={`w-3 h-3 self-end rounded-full ${getColorClass(
                          bet.resultColor
                        )}`}
                      ></div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <h2 className="text-[12px] font-bold">Number:</h2>
                    <h2 className="text-[12px]">{bet.resultUnit}</h2>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
      <div className="flex mb-2 border-t pt-4 w-full items-center justify-between">
        <div className="text-sm text-gray-500">
          {isLoading ? (
            <span>Loading...</span>
          ) : (
            <span>
              Showing {startIndex}-{endIndex} of {totalBets}
            </span>
          )}
        </div>
        <div className="flex gap-4 items-center">
          <Button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1 || isLoading}
            size="icon"
            variant="outline"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm">
            {currentPage} / {totalPages}
          </span>
          <Button
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages || isLoading}
            size="icon"
            variant="outline"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const BetsSkeleton = () => (
  <div className="space-y-2">
    {[...Array(10)].map((_, i) => (
      <div key={i} className="border bg-background rounded-md p-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-10 rounded-sm" />
          <div>
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default UserWin;
