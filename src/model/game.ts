import mongoose from "mongoose";

const gameSchema = new mongoose.Schema({
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  date: {
    type: Date,
    required: true,
  },
  sn: {
    type: Number,
    required: true,
  },
  unit: {
    type: Number,
  },
  color: {
    type: String,
  },
});

const Game = mongoose.models.game || mongoose.model("game", gameSchema);

export default Game;

// User Actions
export const getGames = () => Game.find();
export const getGameById = (id: string) => Game.findById(id);
export const getCurrentGame = (id: string) => Game.find().limit(1);

export const deleteGameById = (id: string) =>
  Game.findOneAndDelete({ _id: id });
