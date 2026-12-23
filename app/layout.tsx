import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { DataLoader } from "@/components/data-loader";
import { SetupCheck } from "@/components/setup-check";
import { AuthProvider } from "@/components/auth-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NutriSnap — 吃得明白的 AI 饮食助手",
  description:
    "拍一张照片，估算热量与营养；按场景给出下一样该吃什么。基于视觉 AI 的轻量饮食记录 PWA。",
  applicationName: "NutriSnap",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "NutriSnap",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f3f1ea",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className={`${inter.variable} min-h-dvh font-sans antialiased`} suppressHydrationWarning>
        <AuthProvider>
          <SetupCheck>
            <DataLoader>
              <main className="relative mx-auto min-h-dvh w-full max-w-md pb-28">{children}</main>
            </DataLoader>
          </SetupCheck>
        </AuthProvider>
      </body>
    </html>
  );
}
