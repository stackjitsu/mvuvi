import type { Metadata, Viewport } from "next";
import { AppRuntime } from "@/components/app-runtime";
import "./globals.css";
import { Bricolage_Grotesque, Geist } from "next/font/google";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: {
    default: "Mvuvi | Coastal fisheries",
    template: "%s | Mvuvi",
  },
  description:
    "BMU-assisted fish landing records for Kenya’s coastal communities, alongside a separate coastal waste evidence workflow.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Mvuvi",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/mvuvi-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/mvuvi-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/mvuvi-apple-touch.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#176943",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geist.variable} ${display.variable} font-sans`}>
      <body>
        <AppRuntime>{children}</AppRuntime>
      </body>
    </html>
  );
}
