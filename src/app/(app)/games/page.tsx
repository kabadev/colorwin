"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Trophy,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getBetHistory, getUserGameStats } from "@/actions/userActions";
import { getGameHistory } from "@/actions/gameAction";
import { useGameContext } from "@/context/gameContext";
import { formatAmount, formatDate, formatTime } from "@/lib/utils";

interface UserBet {
  _id: string;
  isColor: boolean;
  selected: string;
  initAmount: number;
  amount: number;
  fee: number;
  isWin: boolean;
  isSelectable: boolean;
  resultColor?: string;
  resultUnit?: number;
  createdAt: string;
}

interface GlobalGame {
  _id: string;
  period: string;
  sn: string;
  unit: number;
  color: string;
  createdAt: string;
}

const numberClasses: Record<string, string> = {
  "0": "bg-gradient-to-br from-violet-500 to-green-600",
  "1": "bg-red-500",
  "2": "bg-green-500",
  "3": "bg-red-500",
  "4": "bg-green-500",
  "5": "bg-gradient-to-br from-violet-600 to-red-600",
  "6": "bg-green-500",
  "7": "bg-red-500",
  "8": "bg-green-500",
  "9": "bg-red-500",
};

const getColorClass = (color?: string | null) => {
  if (!color) return "bg-gray-400";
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
      return "bg-gradient-to-br from-violet-500 to-green-600";
    default:
      return "bg-gray-400";
  }
};

export default function GamesPage() {
  const { roundVersion } = useGameContext();

  const [stats, setStats] = useState({
    totalPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    totalPending: 0,
    totalStaked: 0,
    winRate: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // My Bets state
  const [bets, setBets] = useState<UserBet[]>([]);
  const [myPage, setMyPage] = useState(1);
  const [myTotalPages, setMyTotalPages] = useState(1);
  const [myTotalBets, setMyTotalBets] = useState(0);
  const [myLoading, setMyLoading] = useState(true);

  // All Games state
  const [allGames, setAllGames] = useState<GlobalGame[]>([]);
  const [allPage, setAllPage] = useState(1);
  const [allTotalPages, setAllTotalPages] = useState(1);
  const [allTotalGames, setAllTotalGames] = useState(0);
  const [allLoading, setAllLoading] = useState(true);

  const loadStats = useCallback(async (silent = false) => {
    if (!silent) setStatsLoading(true);
    try {
      const data = await getUserGameStats();
      setStats(data);
    } finally {
      if (!silent) setStatsLoading(false);
    }
  }, []);

  const loadMyBets = useCallback(async (page: number, silent = false) => {
    if (!silent) setMyLoading(true);
    try {
      const data = await getBetHistory(page, 10, true);
      if (data) {
        setBets(data.bets || []);
        setMyTotalPages(Math.max(1, data.totalPages || 1));
        setMyTotalBets(data.totalBets || 0);
      }
    } finally {
      if (!silent) setMyLoading(false);
    }
  }, []);

  const loadAllGames = useCallback(async (page: number, silent = false) => {
    if (!silent) setAllLoading(true);
    try {
      const data = await getGameHistory(page, 15);
      if (data) {
        setAllGames(data.games || []);
        setAllTotalPages(Math.max(1, data.totalPages || 1));
        setAllTotalGames(data.totalGames || 0);
      }
    } finally {
      if (!silent) setAllLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats(false);
  }, [loadStats]);

  useEffect(() => {
    loadMyBets(myPage, false);
  }, [myPage, loadMyBets]);

  useEffect(() => {
    loadAllGames(allPage, false);
  }, [allPage, loadAllGames]);

  useEffect(() => {
    if (roundVersion > 0) {
      loadStats(true);
      loadMyBets(myPage, true);
      loadAllGames(allPage, true);
    }
  }, [roundVersion, myPage, allPage, loadStats, loadMyBets, loadAllGames]);

  return (
    <main className="w-full py-4 px-2 sm:px-4">
      <div className="flex items-center justify-center">
        <div className="w-full md:w-[70%] max-w-3xl bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden pb-6">
          <div className="flex items-center h-14 bg-primary">
            <Link href="/">
              <Button className="hover:opacity-70">
                <ArrowLeft />
              </Button>
            </Link>
            <h2 className="text-white font-bold text-md">My Games & History</h2>
          </div>

          <div className="p-4 space-y-5">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-100 p-3.5 text-center space-y-1">
                <div className="flex items-center justify-center gap-1 text-xs font-medium text-gray-500">
                  <Gamepad2 className="h-3.5 w-3.5 text-primary" />
                  <span>Total Played</span>
                </div>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mx-auto" />
                ) : (
                  <p className="text-2xl font-extrabold text-gray-900">
                    {stats.totalPlayed}
                  </p>
                )}
                <p className="text-[11px] text-gray-500 truncate">
                  {formatAmount(stats.totalStaked)}
                </p>
              </div>

              <div className="rounded-xl bg-green-50 p-3.5 text-center space-y-1">
                <div className="flex items-center justify-center gap-1 text-xs font-medium text-green-700">
                  <Trophy className="h-3.5 w-3.5 text-green-600" />
                  <span>Total Wins</span>
                </div>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mx-auto" />
                ) : (
                  <p className="text-2xl font-extrabold text-green-600">
                    {stats.totalWins}
                  </p>
                )}
                <p className="text-[11px] text-green-700">
                  {stats.winRate}% win rate
                </p>
              </div>

              <div className="rounded-xl bg-red-50 p-3.5 text-center space-y-1">
                <div className="flex items-center justify-center gap-1 text-xs font-medium text-red-700">
                  <XCircle className="h-3.5 w-3.5 text-red-500" />
                  <span>Total Losses</span>
                </div>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mx-auto" />
                ) : (
                  <p className="text-2xl font-extrabold text-red-600">
                    {stats.totalLosses}
                  </p>
                )}
                <p className="text-[11px] text-red-600">
                  {stats.totalPending > 0
                    ? `${stats.totalPending} pending`
                    : "Settled"}
                </p>
              </div>
            </div>

            {/* Tabs: My Game History & All Game History */}
            <Tabs defaultValue="my-games" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="my-games">
                  My Game History ({myTotalBets})
                </TabsTrigger>
                <TabsTrigger value="all-games">
                  All Game History ({allTotalGames})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="my-games" className="mt-4 space-y-3">
                {myLoading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-xl" />
                    ))}
                  </div>
                ) : bets.length === 0 ? (
                  <div className="rounded-xl bg-gray-100 p-8 text-center text-sm text-gray-500">
                    You haven&apos;t placed any game contracts yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {bets.map((bet) => (
                      <div
                        key={bet._id}
                        className="rounded-xl bg-gray-100/80 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex items-center justify-center w-10 h-10 rounded-lg text-white font-bold shrink-0 ${
                              !bet.isColor
                                ? numberClasses[bet.selected] || "bg-gray-500"
                                : getColorClass(bet.selected)
                            }`}
                          >
                            {bet.isColor
                              ? bet.selected.slice(0, 1).toUpperCase()
                              : bet.selected}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-sm capitalize text-gray-900">
                                {bet.isColor
                                  ? bet.selected
                                  : `Number ${bet.selected}`}
                              </p>
                              <Badge
                                variant={
                                  !bet.isSelectable
                                    ? "outline"
                                    : bet.isWin
                                      ? "secondary"
                                      : "destructive"
                                }
                                className={
                                  !bet.isSelectable
                                    ? "text-amber-700 border-amber-300 bg-amber-50"
                                    : bet.isWin
                                      ? "text-green-700 bg-green-100"
                                      : ""
                                }
                              >
                                {!bet.isSelectable
                                  ? "Pending"
                                  : bet.isWin
                                    ? "Win"
                                    : "Loss"}
                              </Badge>
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">
                              Stake: {formatAmount(bet.initAmount)} • Fee:{" "}
                              {formatAmount(bet.fee)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {bet.isSelectable && bet.resultUnit !== undefined && (
                            <div className="flex items-center justify-end gap-1.5 mb-0.5">
                              <span className="text-xs text-gray-500">
                                Result: <strong>{bet.resultUnit}</strong>
                              </span>
                              <span
                                className={`inline-block w-3 h-3 rounded-full ${getColorClass(
                                  bet.resultColor
                                )}`}
                              />
                            </div>
                          )}
                          <p className="text-xs text-gray-500">
                            {formatDate(bet.createdAt)} •{" "}
                            {formatTime(bet.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between border-t pt-3">
                  <span className="text-xs text-gray-500">
                    Page {myPage} of {myTotalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      disabled={myPage <= 1 || myLoading}
                      onClick={() => setMyPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      disabled={myPage >= myTotalPages || myLoading}
                      onClick={() =>
                        setMyPage((p) => Math.min(myTotalPages, p + 1))
                      }
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="all-games" className="mt-4 space-y-3">
                {allLoading ? (
                  <div className="space-y-2">
                    {[...Array(6)].map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-gray-100/60 overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Period</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Unit</TableHead>
                          <TableHead className="text-right">Color</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allGames.map((game) => (
                          <TableRow key={game._id}>
                            <TableCell className="font-medium text-xs sm:text-sm">
                              {game.period}
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm">
                              {game.sn}
                            </TableCell>
                            <TableCell className="font-bold">
                              {game.unit}
                            </TableCell>
                            <TableCell className="flex justify-end">
                              <div
                                className={`w-5 h-5 rounded-full ${getColorClass(
                                  game.color
                                )}`}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                <div className="flex items-center justify-between border-t pt-3">
                  <span className="text-xs text-gray-500">
                    Page {allPage} of {allTotalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      disabled={allPage <= 1 || allLoading}
                      onClick={() => setAllPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      disabled={allPage >= allTotalPages || allLoading}
                      onClick={() =>
                        setAllPage((p) => Math.min(allTotalPages, p + 1))
                      }
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </main>
  );
}
