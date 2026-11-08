import type { Metadata, Viewport } from "next";
import { AppRuntime } from "@/components/app-runtime";
import "./globals.css";
import { Barlow_Condensed, Lexend } from "next/font/google";

// Lexend was designed for reading ease; it carries all interface text.
const lexend = Lexend({
  subsets: ["latin"],
  variable: "--font-sans",
});

// Condensed numerals for record numbers, weights and counts only, in the
// spirit of painted boat registration numbers.
const plate = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-plate",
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
  themeColor: "#0E3A45",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${lexend.variable} ${plate.variable} font-sans`}>
      <body>
        <AppRuntime>{children}</AppRuntime>
      </body>
    </html>
  );
}
