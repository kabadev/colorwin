"use client";

import { useGameContext } from "@/context/gameContext";
import React from "react";

const CountDown = () => {
  const { countdown } = useGameContext();

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  return (
    <div className="flex items-center justify-center flex-col text-white">
      <h2 className="md:text-7xl text-5xl font-bold">
        {minutes.toString().padStart(2, "0")}:
        {seconds.toString().padStart(2, "0")}
        {/* {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")} */}
      </h2>
      <h2 className="text-[12px]">Count Down</h2>
    </div>
  );
};

export default CountDown;
