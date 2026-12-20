"use client";

import {
  getGameHistory,
  getGameResult,
  getNewGame,
} from "@/actions/gameAction";
import { getBetHistory } from "@/actions/userActions";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

interface Game {
  _id: string;
  period: string;
  date: string;
  sn: string;
  unit: number;
  color: string;
  endTime: Date;
  startTime: Date;
}

interface GameContextType {
  games: Game[];
  currentPage: number;
  totalPages: number;
  totalGames: number;
  isLoading: boolean;
  newGame: Game | null;
  gameResult: Game | null;
  countdown: number;
  isEndGame: boolean;
  setCurrentPage: (page: number | ((prevPage: number) => number)) => void;
  fetchGames: (page: number) => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGameContext = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGameContext must be used within a GameProvider");
  }
  return context;
};

export const GameProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [games, setGames] = useState<Game[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalGames, setTotalGames] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [newGame, setNewGame] = useState<Game | null>(null);
  const [gameResult, setGameResult] = useState<Game | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [isEndGame, setIsEndGame] = useState<boolean>(true);

  const fetchGames = async (page: number) => {
    setIsLoading(true);
    try {
      const result = await getGameHistory(page);
      setGames(result.games);
      setCurrentPage(result.currentPage);
      setTotalPages(result.totalPages);
      setTotalGames(result.totalGames);
    } catch (error) {
      console.error("Error fetching games:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNewGame = async () => {
    try {
      const result = await getNewGame();
      setNewGame(result);
    } catch (error) {
      console.error("Error fetching new game:", error);
    }
  };

  const fetchGameResult = async () => {
    try {
      const result = await getGameResult();
      setGameResult(result);
    } catch (error) {
      console.error("Error fetching new game:", error);
    }
  };

  useEffect(() => {
    fetchGames(currentPage);
  }, [currentPage]);

  useEffect(() => {
    fetchNewGame();
    fetchGameResult();
    getBetHistory();
  }, []);

  useEffect(() => {
    if (newGame?.endTime) {
      const calculateTimeLeft = () => {
        const difference =
          new Date(newGame?.endTime).getTime() - new Date().getTime();
        return Math.max(0, Math.floor(difference / 1000));
      };

      setCountdown(calculateTimeLeft());

      const timer = setInterval(() => {
        const newTimeLeft = calculateTimeLeft();
        setIsEndGame(false);
        setCountdown(newTimeLeft);
        if (newTimeLeft < 31) {
          setIsEndGame(true);
        }
        if (newTimeLeft === 0) {
          clearInterval(timer);
          fetchGames(currentPage);
          fetchNewGame();
          fetchGameResult();
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [newGame?.endTime]);

  return (
    <GameContext.Provider
      value={{
        games,
        currentPage,
        totalPages,
        totalGames,
        isLoading,
        newGame,
        gameResult,
        countdown,
        isEndGame,
        setCurrentPage,
        fetchGames,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};
