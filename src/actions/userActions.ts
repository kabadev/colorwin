"use server";

import { connect } from "@/lib/db";
import { mongooseConnect } from "@/lib/mongoose";
import Bet from "@/model/bet";
import User from "@/model/user";
import Transaction from "@/model/transaction";
import { currentUser } from "@clerk/nextjs/server";

export async function createUser(user: any) {
  try {
    await connect();
    const newUser = await User.create(user);
    return JSON.parse(JSON.stringify(newUser));
  } catch (error) {
    console.log(error);
  }
}

export async function getUserDetail() {
  mongooseConnect();
  const user = await currentUser();

  const userData: any = await User.findOne({ clerkId: user?.id });
  const currentUserData = JSON.parse(JSON.stringify(userData));
  return currentUserData;
}

export async function getBetHistory(page: number = 1, pageSize: number = 10) {
  try {
    // Ensure database connection
    mongooseConnect();

    // Get the current user
    const user = await currentUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    const userData = await User.findOne({ clerkId: user.id });
    // Fetch total number of bets for the user
    const totalBets = await Bet.countDocuments({
      userId: userData.clerkId,
      isSelectable: true,
    });

    // Calculate total pages
    const totalPages = Math.ceil(totalBets / pageSize);

    // Fetch bets for the given page with sorting and pagination
    const bets = await Bet.find({
      userId: userData.clerkId,
      isSelectable: true,
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    // Construct response data
    const betData = {
      bets,
      currentPage: page,
      totalPages,
      totalBets,
    };

    // console.log(JSON.parse(JSON.stringify(betData)));

    return JSON.parse(JSON.stringify(betData));
  } catch (error) {
    console.error("Error fetching bet history:", error);
    // throw new Error("Failed to fetch bet history");
  }
}

export async function getTransactionHistory(page: number = 1, pageSize: number = 10) {
  try {
    mongooseConnect();

    const user = await currentUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    const userData = await User.findOne({ clerkId: user.id });
    if (!userData) {
      return { transactions: [], currentPage: page, totalPages: 0, totalTransactions: 0 };
    }

    const totalTransactions = await Transaction.countDocuments({
      userId: userData._id,
    });

    const totalPages = Math.ceil(totalTransactions / pageSize);

    const transactions = await Transaction.find({
      userId: userData._id,
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const result = {
      transactions,
      currentPage: page,
      totalPages,
      totalTransactions,
    };

    return JSON.parse(JSON.stringify(result));
  } catch (error) {
    console.error("Error fetching transaction history:", error);
    return { transactions: [], currentPage: page, totalPages: 0, totalTransactions: 0 };
  }
}
