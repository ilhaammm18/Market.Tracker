import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Market.Tracker",
    short_name: "MarketTracker",
    description:
      "Platform analitik saham & aset global real-time (IDX, US, KRX, ASX, ETF, Kripto) dengan grafik OHLC, portfolio rebalancing, smart price alerts, dan simulator DCA.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#040914",
    theme_color: "#F5B700",
    categories: ["finance", "business", "productivity"],
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Market Terminal",
        short_name: "Terminal",
        description: "Buka analisis grafik OHLC & indikator teknikal real-time",
        url: "/market",
        icons: [{ src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      {
        name: "Home Overview",
        short_name: "Home",
        description: "Lihat ringkasan portofolio & snapshot pasar global",
        url: "/",
        icons: [{ src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
    ],
  };
}
