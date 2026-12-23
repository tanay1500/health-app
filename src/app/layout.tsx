import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AuthGuard from "@/components/authGuard";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Health Quest",
  description: "Gamified personal fitness & reward tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-200 text-slate-900 antialiased`}>
        <AuthGuard>{children}</AuthGuard>
      </body>
    </html>
  );
}
