"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

import { BetDialog } from "./BetDialog";
import { useGameContext } from "@/context/gameContext";
import UserWin from "./UserWin";
const COLORS = ["Green", "Red", "Violet"] as const;
const NUMBERS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

type Color = (typeof COLORS)[number];
type Number = (typeof NUMBERS)[number];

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

const BetComponent: React.FC = () => {
  const { isEndGame } = useGameContext();
  const [isColor, setIsColor] = React.useState(false);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [selectedBet, setSelectedBet] = React.useState<Color | Number | null>(
    null
  );

  const handleSelection = (isColor: boolean, bet: Color | Number): any => {
    setIsDialogOpen(true);
    setSelectedBet(bet);
    setIsColor(isColor);
  };

  return (
    <div className="w-full md:w-[30%]">
      {isEndGame ? (
        <section aria-labelledby="game-time-end">
          <h2 id="game-time-end" className="text-md font-bold">
            Game Time End
          </h2>
          <div className="flex items-center justify-between mt-2">
            {COLORS.map((color) => (
              <Button key={color} variant="secondary" disabled>
                Join {color}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2 items-center justify-between mt-4">
            {NUMBERS.map((number) => (
              <Button key={number} variant="secondary" disabled>
                {number}
              </Button>
            ))}
          </div>
        </section>
      ) : (
        <section aria-labelledby="join-now">
          <h2 id="join-now" className="text-md font-bold mt-4">
            Join Now
          </h2>
          <div className="flex items-center justify-between mt-2">
            {COLORS.map((color) => (
              <Button
                key={color}
                color={color}
                onClick={() => handleSelection(true, color)}
                className={colorClasses[color]}
              >
                Join {color}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2 items-center justify-between mt-4">
            {NUMBERS.map((number) => (
              <Button
                key={number}
                onClick={() => handleSelection(false, number)}
                className={numberClasses[number]}
              >
                {number}
              </Button>
            ))}
          </div>
        </section>
      )}

      <BetDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        selectedBet={selectedBet || ""}
        isColor={isColor}
      />

      <div className="mt-6 max-md:hidden">
        <UserWin />
      </div>
    </div>
  );
};
export default BetComponent;
