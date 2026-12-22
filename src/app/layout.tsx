import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/bottomNav";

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
        {/* Centered mobile-app shell */}
        <div className="mx-auto min-h-screen max-w-md bg-slate-50 pb-24 shadow-md">
          {children}
        </div>
        <BottomNav />
      </body>
    </html>
  );
}
