import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { GameProvider } from "@/context/gameContext";
import { UserProvider } from "@/context/userContext";
import { ToastProvider } from "@/components/ui/toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Color Win",
  description: "Color Win - Predict, Play & Win",
  icons: {
    icon: "/cwinlogo1.png",
    shortcut: "/cwinlogo1.png",
    apple: "/cwinlogo1.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className={inter.className}>
          <UserProvider>
            <GameProvider>
              <ToastProvider>{children}</ToastProvider>
            </GameProvider>
          </UserProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
