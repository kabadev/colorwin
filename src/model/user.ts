import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  address: {
    type: String,
  },
  email: {
    type: String,
    required: true,
  },
  contact: {
    type: String,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },

  photo: {
    fileName: {
      type: String,
    },
    key: {
      type: String,
    },
  },
});

import { Schema, model, models } from "mongoose";

const UserSchema = new Schema({
  clerkId: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  username: {
    type: String,
    unique: true,
  },
  photo: {
    type: String,
    required: true,
  },
  firstName: {
    type: String,
  },
  lastName: {
    type: String,
  },
  balance: {
    type: Number,
    default: 200,
  },
});

const User = models?.User || model("User", UserSchema);

export default User;

// User Actions
export const getUsers = () => User.find();
export const getUserById = (id: string) => User.findById(id);

export const getUserByEmail = (email: string) => User.findOne({ email });

export const deleteUserById = (id: string) =>
  User.findOneAndDelete({ _id: id });
