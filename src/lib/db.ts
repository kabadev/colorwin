import { mongooseConnect } from "./mongoose";

export const connect = async () => {
  return mongooseConnect();
};
