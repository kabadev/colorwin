"use client";

import React, { useState } from "react";
import { useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

const ForgetPassword = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [successfulCreation, setSuccessfulCreation] = useState(false);
  const [complete, setComplete] = useState(false);
  const [secondFactor, setSecondFactor] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { signIn, fetchStatus } = useSignIn();

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!signIn) return;

    const { error: createError } = await signIn.create({
      identifier: email,
    });
    if (createError) {
      setErrorMessage(createError.longMessage || createError.message || "Failed to start password reset");
      return;
    }

    const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
    if (sendError) {
      setErrorMessage(sendError.longMessage || sendError.message || "Failed to send reset code");
      return;
    }

    setSuccessfulCreation(true);
  }

  async function reset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!signIn) return;

    const { error: verifyError } = await signIn.resetPasswordEmailCode.verifyCode({
      code,
    });
    if (verifyError) {
      setErrorMessage(verifyError.longMessage || verifyError.message || "Invalid verification code");
      return;
    }

    const { error: submitError } = await signIn.resetPasswordEmailCode.submitPassword({
      password,
    });
    if (submitError) {
      setErrorMessage(submitError.longMessage || submitError.message || "Failed to update password");
      return;
    }

    if (signIn.status === "needs_second_factor") {
      setSecondFactor(true);
    } else if (signIn.status === "complete") {
      await signIn.finalize({
        navigate: async () => {
          router.push("/");
        },
      });
      setComplete(true);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-between p-24">
      <div className="bg-[#212121] p-8 rounded shadow-md w-96 text-white">
        <h1 className="text-4xl text-center font-semibold mb-8">
          {successfulCreation && !complete ? "New Password" : "Forgot Password"}
        </h1>
        {errorMessage && (
          <p className="text-red-400 text-sm mb-4 text-center">{errorMessage}</p>
        )}
        <form onSubmit={!successfulCreation ? create : reset}>
          {!successfulCreation && !complete && (
            <>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 text-black rounded px-3 py-2 mb-4 focus:outline-none focus:border-blue-400 focus:text-black"
                placeholder="Email"
                required
              />

              <button
                type="submit"
                disabled={fetchStatus === "fetching"}
                className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:opacity-50"
              >
                {fetchStatus === "fetching" ? "Sending..." : "Submit"}
              </button>
            </>
          )}
          {successfulCreation && !complete && (
            <>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 text-black rounded px-3 py-2 mb-4 focus:outline-none focus:border-blue-400 focus:text-black"
                placeholder="New Password"
                required
              />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full border border-gray-300 text-black rounded px-3 py-2 mb-4 focus:outline-none focus:border-blue-400 focus:text-black"
                placeholder="Code"
                required
              />

              <button
                type="submit"
                disabled={fetchStatus === "fetching"}
                className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:opacity-50"
              >
                {fetchStatus === "fetching" ? "Resetting..." : "Submit"}
              </button>
            </>
          )}
          {complete && "You have successfully changed your password"}
          {secondFactor && "2FA is required, this UI does not handle that"}
        </form>
      </div>
    </div>
  );
};

export default ForgetPassword;
