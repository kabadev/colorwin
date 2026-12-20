"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useGameContext } from "@/context/gameContext";
import { TableSkeleton } from "./TableSkeleton";

const History = () => {
  const {
    games,
    currentPage,
    totalPages,
    totalGames,
    isLoading,
    setCurrentPage,
  } = useGameContext();

  const startIndex = (currentPage - 1) * 10 + 1;
  const endIndex = Math.min(currentPage * 10, totalGames);

  return (
    <div>
      <h2 className="text-md font-bold">Records</h2>
      <Table className="mb-4">
        <TableCaption></TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Period</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead className="text-right">Color</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableSkeleton />
          ) : (
            games.map((game) => (
              <TableRow key={game._id}>
                <TableCell className="font-medium">{game.period}</TableCell>
                <TableCell>{game.sn}</TableCell>
                <TableCell>{game.unit}</TableCell>
                <TableCell className="text-right flex justify-end">
                  {game.color === "green" && (
                    <div className="w-5 h-5 self-end rounded-full bg-green-500"></div>
                  )}
                  {game.color === "red" && (
                    <div className="w-5 h-5 rounded-full bg-red-500"></div>
                  )}
                  {game.color === "green,violet" && (
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500 to-green-600"></div>
                  )}
                  {game.color === "red,violet" && (
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-600 to-red-600"></div>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <div className="flex mb-20 border-t pt-4 w-full items-center justify-between">
        <div className="text-sm text-gray-500">
          {isLoading ? (
            <span>Loading...</span>
          ) : (
            <span>
              Showing {startIndex}-{endIndex} of {totalGames}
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

export default History;
