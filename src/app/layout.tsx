import type { Metadata, Viewport } from "next";
import { AppRuntime } from "@/components/app-runtime";
import "./globals.css";
import localFont from "next/font/local";

// Lexend was designed for reading ease; it carries all interface text.
// Fonts are self-hosted (fontsource files in src/app/fonts) so builds do not
// fetch from Google Fonts; CI runs without outbound network access.
const lexend = localFont({
  src: [
    {
      path: "./fonts/lexend-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/lexend-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/lexend-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/lexend-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
});

// Condensed numerals for record numbers, weights and counts only, in the
// spirit of painted boat registration numbers.
const plate = localFont({
  src: [
    {
      path: "./fonts/barlow-condensed-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/barlow-condensed-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-plate",
  display: "swap",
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
    <html
      lang="en"
      className={`${lexend.variable} ${plate.variable} font-sans`}
    >
      <body>
        <AppRuntime>{children}</AppRuntime>
      </body>
    </html>
  );
}
