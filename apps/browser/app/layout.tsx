import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ScrollbarWidth } from "../components/ScrollbarWidth";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "IQ IQons",
  description: "IQ icon library browser",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full flex flex-col">
        <div className="w-full flex flex-col h-full mx-auto px-10" style={{ maxWidth: 1440 }}>
          {children}
          <ScrollbarWidth />
        </div>
      </body>
    </html>
  );
}
