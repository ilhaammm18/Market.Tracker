import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const SITE_URL = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#040914",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Market.Tracker — Global Stock Intelligence & Portfolio Analytics",
    template: "%s | Market.Tracker",
  },
  description:
    "Platform analitik saham & aset global real-time (BEI/IDX, NASDAQ, NYSE, KRX, ASX, ETF, dan Kripto) dengan grafik OHLC Candlestick (SMA 20, EMA 50, RSI 14), Multi-Asset Portfolio PnL Tracker, Risk Rebalancing, Smart Price Alerts, dan Simulator DCA.",
  keywords: [
    "Market.Tracker",
    "saham IDX",
    "BEI",
    "stock tracker Indonesia",
    "real-time stock chart",
    "candlestick OHLC",
    "SMA 20",
    "EMA 50",
    "RSI 14",
    "portfolio PnL tracker",
    "DCA simulator",
    "smart price alerts",
    "kalkulator lot saham",
    "NASDAQ",
    "crypto tracker",
  ],
  authors: [{ name: "Muhammad Nur Ilham", url: "https://github.com/ilhaammm18" }],
  creator: "Muhammad Nur Ilham",
  publisher: "Market.Tracker",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Market.Tracker",
    title: "Market.Tracker — Institutional-Grade Global Market Intelligence",
    description:
      "Pantau saham BEI (.JK), Wall Street, KRX, ASX, ETF & Kripto secara real-time lengkap dengan indikator teknikal, portfolio rebalancing, smart price alerts, dan simulator DCA.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Market.Tracker — Global Stock Intelligence & Portfolio Analytics",
    description:
      "Real-time multi-exchange stock tracking (IDX, US, KRX, ASX, Crypto), OHLC charts, portfolio PnL & rebalancing, smart alerts, and DCA simulator.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Market.Tracker",
  },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-[#040914] text-slate-100 antialiased selection:bg-[#F5B700] selection:text-navy-950">
        <AuthProvider>
          <PwaRegistrar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
