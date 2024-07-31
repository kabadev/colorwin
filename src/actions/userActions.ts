"use server";

import { connect } from "@/lib/db";
import User from "@/model/user";

export async function createUser(user: any) {
  try {
    await connect();
    const newUser = new User(user);
    const saveUser = await newUser.save();
    return saveUser;
  } catch (error) {
    console.log(error);
  }
}
