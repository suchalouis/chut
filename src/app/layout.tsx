import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { FeedbackWidget } from "@/components/feedback-widget";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Chut.",
  description: "Chut. : organisez vos Secret Santa en ligne, sans bouts de papier.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}
        <Suspense>
          <FeedbackWidget />
        </Suspense>
      </body>
    </html>
  );
}
