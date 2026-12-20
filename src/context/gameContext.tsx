"use client";

import {
  getGameHistory,
  getGameResult,
  getNewGame,
} from "@/actions/gameAction";
import { useUserContext } from "@/context/userContext";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from "react";

interface Game {
  _id: string;
  period: string;
  date: string;
  sn: string | null;
  unit: number | null;
  color: string | null;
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
  isTransitioning: boolean;
  roundVersion: number;
  setCurrentPage: (page: number | ((prevPage: number) => number)) => void;
  fetchGames: (page: number, silent?: boolean) => Promise<void>;
  refreshAll: (silent?: boolean) => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGameContext = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGameContext must be used within a GameProvider");
  }
  return context;
};

const POLL_NEXT_ROUND_MS = 2000;
const SETTLEMENT_FOLLOWUP_MS = 2500;

export const GameProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { fetchUserDetails } = useUserContext();

  const [games, setGames] = useState<Game[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalGames, setTotalGames] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [newGame, setNewGame] = useState<Game | null>(null);
  const [gameResult, setGameResult] = useState<Game | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [isEndGame, setIsEndGame] = useState<boolean>(true);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [roundVersion, setRoundVersion] = useState<number>(0);

  const currentPageRef = useRef<number>(currentPage);
  const currentGameIdRef = useRef<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settlementTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  const fetchGames = useCallback(async (page: number, silent: boolean = false) => {
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const result = await getGameHistory(page);
      if (result) {
        setGames(result.games || []);
        setCurrentPage(result.currentPage || page);
        setTotalPages(result.totalPages || 1);
        setTotalGames(result.totalGames || 0);
      }
    } catch (error) {
      console.error("Error fetching games:", error);
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  const fetchGameResult = useCallback(async () => {
    try {
      const result = await getGameResult();
      if (result) {
        setGameResult(result);
      }
    } catch (error) {
      console.error("Error fetching game result:", error);
    }
  }, []);

  const fetchNewGame = useCallback(async (): Promise<Game | null> => {
    try {
      const result = await getNewGame();
      if (result) {
        currentGameIdRef.current = result._id;
        setNewGame(result);
      }
      return result;
    } catch (error) {
      console.error("Error fetching new game:", error);
      return null;
    }
  }, []);

  const refreshAll = useCallback(
    async (silent: boolean = true) => {
      await Promise.all([
        fetchNewGame(),
        fetchGameResult(),
        fetchGames(currentPageRef.current, silent),
        fetchUserDetails(silent),
      ]);
      setRoundVersion((v) => v + 1);
    },
    [fetchNewGame, fetchGameResult, fetchGames, fetchUserDetails]
  );

  // Poll until gameserver creates the next round (handles cron delay & clock skew)
  const pollForNextRound = useCallback(
    (expiredGameId: string | null) => {
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }
      setIsTransitioning(true);
      setIsEndGame(true);

      const attempt = async () => {
        try {
          const latest = await getNewGame();
          const hasNewRound =
            latest &&
            (latest._id !== expiredGameId ||
              new Date(latest.endTime).getTime() > Date.now());

          if (hasNewRound) {
            currentGameIdRef.current = latest._id;
            setNewGame(latest);
            setIsTransitioning(false);

            // Immediately sync result, history, user balance, and bet records silently
            await Promise.all([
              fetchGameResult(),
              fetchGames(currentPageRef.current, true),
              fetchUserDetails(true),
            ]);
            setRoundVersion((v) => v + 1);

            // Follow-up sync after gameserver finishes settling all bets for the previous round
            if (settlementTimerRef.current) {
              clearTimeout(settlementTimerRef.current);
            }
            settlementTimerRef.current = setTimeout(async () => {
              await fetchUserDetails(true);
              setRoundVersion((v) => v + 1);
            }, SETTLEMENT_FOLLOWUP_MS);
            return;
          }
        } catch (error) {
          console.error("Error polling for next round:", error);
        }

        pollTimerRef.current = setTimeout(attempt, POLL_NEXT_ROUND_MS);
      };

      attempt();
    },
    [fetchGameResult, fetchGames, fetchUserDetails]
  );

  useEffect(() => {
    fetchGames(currentPage);
  }, [currentPage, fetchGames]);

  useEffect(() => {
    fetchNewGame();
    fetchGameResult();

    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      if (settlementTimerRef.current) clearTimeout(settlementTimerRef.current);
    };
  }, [fetchNewGame, fetchGameResult]);

  // Re-sync immediately when user returns to the tab or unlocks their phone
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshAll(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshAll]);

  useEffect(() => {
    if (!newGame?.endTime) return;

    const calculateTimeLeft = () => {
      const difference = new Date(newGame.endTime).getTime() - Date.now();
      return Math.max(0, Math.floor(difference / 1000));
    };

    const initialLeft = calculateTimeLeft();
    setCountdown(initialLeft);
    setIsEndGame(initialLeft < 31);

    if (initialLeft === 0) {
      pollForNextRound(newGame._id);
      return;
    }

    setIsTransitioning(false);

    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeLeft();
      setCountdown(newTimeLeft);
      setIsEndGame(newTimeLeft < 31);

      if (newTimeLeft === 0) {
        clearInterval(timer);
        pollForNextRound(newGame._id);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [newGame?._id, newGame?.endTime, pollForNextRound]);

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
        isTransitioning,
        roundVersion,
        setCurrentPage,
        fetchGames,
        refreshAll,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};
