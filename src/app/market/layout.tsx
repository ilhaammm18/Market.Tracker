import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Market Terminal — Live OHLC Chart, Indikator Teknikal & Komparasi Saham",
  description:
    "Ruang kerja analitik pasar global real-time di Market.Tracker: grafik Area & Candlestick OHLC dengan SMA 20, EMA 50, RSI 14, Bento Grid Fundamental, Head-to-Head Return Comparison, Kalkulator Lot IDX, Simulator DCA, dan Berita Pasar Terkini.",
  alternates: {
    canonical: "/market",
  },
  openGraph: {
    title: "Market Terminal | Market.Tracker",
    description:
      "Analisis teknikal & fundamental saham BEI/IDX, NASDAQ, NYSE, KRX, ASX, ETF, dan Kripto secara real-time dalam satu terminal interaktif.",
    url: "/market",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Market Terminal | Market.Tracker",
    description:
      "Live multi-exchange OHLC charting, SMA 20 / EMA 50 / RSI 14, head-to-head comparison, IDX lot calculator, and DCA simulator.",
  },
};

export default function MarketLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
