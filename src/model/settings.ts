import mongoose from "mongoose";
import { mongooseConnect } from "@/lib/mongoose";

export interface IPlatformSettings {
  key: string;
  betFeePercent: number;
  payinFeePercent: number;
  payoutFeePercent: number;
}

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "platform",
    },
    betFeePercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 50,
    },
    payinFeePercent: {
      type: Number,
      default: 1.5,
      min: 0,
      max: 50,
    },
    payoutFeePercent: {
      type: Number,
      default: 2,
      min: 0,
      max: 50,
    },
  },
  { timestamps: true }
);

const PlatformSettings =
  mongoose.models.platformSettings ||
  mongoose.model("platformSettings", platformSettingsSchema);

export async function getPlatformSettings(): Promise<{
  betFeePercent: number;
  payinFeePercent: number;
  payoutFeePercent: number;
}> {
  await mongooseConnect();
  let doc: any = await PlatformSettings.findOne({ key: "platform" }).lean();
  if (!doc) {
    try {
      doc = await PlatformSettings.create({
        key: "platform",
        betFeePercent: 10,
        payinFeePercent: 1.5,
        payoutFeePercent: 2,
      });
    } catch {
      doc = await PlatformSettings.findOne({ key: "platform" }).lean();
    }
  }
  return {
    betFeePercent:
      typeof doc?.betFeePercent === "number" ? doc.betFeePercent : 10,
    payinFeePercent:
      typeof doc?.payinFeePercent === "number" ? doc.payinFeePercent : 1.5,
    payoutFeePercent:
      typeof doc?.payoutFeePercent === "number" ? doc.payoutFeePercent : 2,
  };
}

export default PlatformSettings;
