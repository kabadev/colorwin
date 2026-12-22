import mongoose from "mongoose";
import { mongooseConnect } from "@/lib/mongoose";

export interface PlatformSettingsValues {
  betFeePercent: number;
  payinFeePercent: number;
  payoutFeePercent: number;
  maxBetAmount: number;
  dailyWithdrawLimit: number;
  withdrawCooldownMinutes: number;
  withdrawApprovalThreshold: number;
}

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "platform",
    },
    betFeePercent: { type: Number, default: 10, min: 0, max: 50 },
    payinFeePercent: { type: Number, default: 1.5, min: 0, max: 50 },
    payoutFeePercent: { type: Number, default: 2, min: 0, max: 50 },
    maxBetAmount: { type: Number, default: 500, min: 1, max: 100000 },
    dailyWithdrawLimit: { type: Number, default: 5000, min: 10, max: 1000000 },
    withdrawCooldownMinutes: { type: Number, default: 5, min: 0, max: 1440 },
    withdrawApprovalThreshold: { type: Number, default: 1000, min: 0, max: 1000000 },
  },
  { timestamps: true }
);

const PlatformSettings =
  mongoose.models.platformSettings ||
  mongoose.model("platformSettings", platformSettingsSchema);

export async function getPlatformSettings(): Promise<PlatformSettingsValues> {
  await mongooseConnect();
  let doc: any = await PlatformSettings.findOne({ key: "platform" }).lean();
  if (!doc) {
    try {
      doc = await PlatformSettings.create({ key: "platform" });
    } catch {
      doc = await PlatformSettings.findOne({ key: "platform" }).lean();
    }
  }
  return {
    betFeePercent: typeof doc?.betFeePercent === "number" ? doc.betFeePercent : 10,
    payinFeePercent: typeof doc?.payinFeePercent === "number" ? doc.payinFeePercent : 1.5,
    payoutFeePercent: typeof doc?.payoutFeePercent === "number" ? doc.payoutFeePercent : 2,
    maxBetAmount: typeof doc?.maxBetAmount === "number" ? doc.maxBetAmount : 500,
    dailyWithdrawLimit: typeof doc?.dailyWithdrawLimit === "number" ? doc.dailyWithdrawLimit : 5000,
    withdrawCooldownMinutes: typeof doc?.withdrawCooldownMinutes === "number" ? doc.withdrawCooldownMinutes : 5,
    withdrawApprovalThreshold: typeof doc?.withdrawApprovalThreshold === "number" ? doc.withdrawApprovalThreshold : 1000,
  };
}

export default PlatformSettings;
