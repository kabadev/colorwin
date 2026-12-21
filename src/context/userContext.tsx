"use client";

import { getUserDetail } from "@/actions/userActions";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";

interface User {
  clerkId: string;
  email: string;
  username?: string;
  photo: string;
  firstName?: string;
  lastName?: string;
  balance: number;
  isAdmin?: boolean;
  isBanned?: boolean;
}

interface UserContextType {
  currentUserDetail: User | null;
  isLoading: boolean;
  fetchUserDetails: (silent?: boolean) => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUserContext = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUserContext must be used within a UserProvider");
  }
  return context;
};

export const UserProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [currentUserDetail, setCurrentUserDetail] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchUserDetails = useCallback(async (silent: boolean = false) => {
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const userDetail: any = await getUserDetail();
      if (userDetail) {
        setCurrentUserDetail(userDetail);
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchUserDetails();
  }, [fetchUserDetails]);

  return (
    <UserContext.Provider
      value={{
        currentUserDetail,
        isLoading,
        fetchUserDetails,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
