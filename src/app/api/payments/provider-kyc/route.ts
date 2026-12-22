import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  ALLOWED_MOMO_PROVIDERS,
  MomoProvider,
  fetchMonimeProviderKyc,
  normalizeSierraLeoneMobile,
  toE164SierraLeone,
} from "@/lib/monime";

export async function GET(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const rl = checkRateLimit(`kyc:${userId}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many verification requests. Please wait ${rl.retryAfterSeconds}s.`,
        },
        { status: 429 },
      );
    }

    const { searchParams } = new URL(request.url);
    const provider = searchParams.get("provider") as MomoProvider | null;
    const rawMobile = searchParams.get("mobile") || "";

    if (!provider || !ALLOWED_MOMO_PROVIDERS.includes(provider)) {
      return NextResponse.json(
        { success: false, message: "Invalid provider. Allowed: m17, m18" },
        { status: 400 },
      );
    }

    const cleanMobile = normalizeSierraLeoneMobile(rawMobile);
    if (!cleanMobile) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid 8-digit Sierra Leone mobile number is required",
        },
        { status: 400 },
      );
    }

    const e164Mobile = toE164SierraLeone(cleanMobile);

    let kyc;
    try {
      kyc = await fetchMonimeProviderKyc(provider, e164Mobile);
    } catch {
      // Fallback to local 0-prefixed format if provider expects local MSISDN
      kyc = await fetchMonimeProviderKyc(provider, `0${cleanMobile}`);
    }

    const holderName =
      kyc.account?.holderName?.trim() || kyc.account?.name?.trim() || "";

    return NextResponse.json({
      success: true,
      kyc: {
        accountId: kyc.account?.id || e164Mobile,
        holderName,
        accountName: kyc.account?.name || holderName,
        providerId: kyc.provider?.id || provider,
        providerName:
          kyc.provider?.name ||
          (provider === "m17" ? "Orange Money" : "Afri Money"),
        providerType: kyc.provider?.type || "momo",
      },
    });
  } catch (error: any) {
    console.error("Provider KYC lookup failed:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error?.message ||
          "Could not verify this mobile money number for the selected provider.",
      },
      { status: 404 },
    );
  }
}
