<div align="center">

# 🌐 Market.Tracker
### Institutional-Grade Global Market Intelligence & Stock Tracking Web Application

*Real-time multi-exchange equity & crypto tracking, interactive OHLC technical charting (SMA 20 · EMA 50 · RSI 14), head-to-head return benchmarking, smart IDX lot simulation, and live financial news in a modern Dark-Mode Glassmorphism interface.*

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_Cloud_Sync-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vitest](https://img.shields.io/badge/Vitest-2.1-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![CI](https://github.com/ilhaammm18/Market.Tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/ilhaammm18/Market.Tracker/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/Version-2.1.0-F5B700?style=for-the-badge)](./CHANGELOG.md)
[![License](https://img.shields.io/badge/License-MIT-emerald?style=for-the-badge)](#contributing--author)

---

[**Explore Features**](#-key-features) · [**Screenshots**](#-application-preview) · [**Tech Stack**](#-technology-stack) · [**Setup & Supabase**](#-installation--setup) · [**Deploy to Vercel**](#-deploy-to-vercel) · [**Testing**](#-testing--quality-assurance) · [**Changelog**](./CHANGELOG.md)

</div>

---

## 📑 Table of Contents

1. [About The Project](#-about-the-project)
2. [Key Features](#-key-features)
3. [Application Preview](#-application-preview)
4. [Technology Stack](#-technology-stack)
5. [Project Structure](#-project-structure)
6. [Installation & Setup](#-installation--setup)
7. [How to Use](#-how-to-use)
8. [Data Sources & Architecture](#-data-sources--architecture)
9. [Future Roadmap](#-future-roadmap)
10. [Contributing & Author](#-contributing--author)

---

## 🏛 About The Project

**Market.Tracker** adalah aplikasi web *Global Market Intelligence* bergaya *Fintech Modern* (**Dark-Mode Navy `#040914` & Gold `#F5B700` dengan Glassmorphism**) yang dirancang untuk membantu investor ritel maupun analis memantau pergerakan harga saham dan aset global secara *real-time* tanpa memerlukan API key berbayar.

### Masalah yang Diselesaikan
Banyak *tracker* saham modern mengalami kendala berikut:
- Terbatas pada satu bursa saja atau mencampuradukkan format desimal mata uang (misalnya menampilkan desimal sen pada Rupiah `IDR` atau Won `KRW`).
- Tidak mengenali aturan satuan **1 Lot = 100 Lembar** yang berlaku di Bursa Efek Indonesia (**BEI / IDX**).
- Menampilkan grafik statis tanpa indikator teknikal esensial (**SMA**, **EMA**, **RSI**) maupun perbandingan performa *head-to-head* antar emiten.

### Solusi Arsitektur Dual-View
Pada versi **v1.2.0**, **Market.Tracker** mengadopsi arsitektur **Dual-View Route**:
1. **Interactive Fintech Landing Page (`/`)**: Halaman muka eksekutif dengan *Global Ticker Tape*, *Hero Quick Search* berfitur *autocomplete*, **Live Market Snapshot** (4 kartu mini interaktif dengan *sparkline* & pembacaan `RSI 14`), serta *Platform Capabilities Bento Showcase*.
2. **Full Market Terminal (`/market`)**: Ruang kerja analitik mendalam yang mencakup *Hero Orbital Chart*, *Bento Grid Fundamental*, *Head-to-Head Return & Smart IDX Lot Simulator*, *Live Market News*, serta *Multi-Market Explorer* yang terbagi ke dalam navigasi interaktif `01 / 04` hingga `04 / 04`.

---

## ✨ Key Features

### 1. 🖥️ Dual-View Experience (`LandingSection.tsx` & `/market`)
- **Landing Page (`/`)**: Menyajikan ikhtisar pasar secara instan melalui komponen `LandingSection.tsx`. Pengguna dapat mencari saham dari seluruh dunia atau mengeklik kartu *Live Market Snapshot* (`BBCA.JK`, `NVDA`, `BTC-USD`, `AAPL`) untuk langsung melompat ke terminal analisis melalui *deep-link* `/market?ticker=SYMBOL`.
- **Market Terminal (`/market`)**: Dashboard penuh dengan *scroll-spy* otomatis (`01 OVERVIEW`, `02 FUNDAMENTALS`, `03 COMPARE & SIMULATOR`, `04 MARKET NEWS`) dan *header* navigasi yang memudahkan perpindahan antar halaman.

### 2. 🌍 Real-Time Multi-Exchange & Multi-Currency Tracking
Memantau saham, ETF, dan aset kripto lintas 6 bursa utama dunia:
- **BEI / IDX (Indonesia)** — Saham *blue-chip* & *second-liner* (`BBCA`, `BMRI`, `BBRI`, `TLKM`, `ASII`, `BREN`, `ANTM`, `GOTO`, dll.) dengan akhiran `.JK`.
- **NASDAQ & NYSE (Amerika Serikat)** — Saham teknologi & ETF global (`AAPL`, `NVDA`, `MSFT`, `VOO`, `QQQ`).
- **KRX (Korea Selatan)** — Ekuitas unggulan Korea (`005930.KS` Samsung Electronics).
- **ASX (Australia)** — Emiten komoditas & pertambangan (`BHP.AX`).
- **CRYPTO (Global 24/7)** — Aset digital dalam denominasi USD (`BTC-USD`, `ETH-USD`, `SOL-USD`).
- **Presisi Mata Uang (`src/lib/utils.ts`)**: Otomatis membulatkan harga `IDR` dan `KRW` ke bilangan bulat (`Math.round`) serta mempertahankan 2 angka desimal untuk `USD` dan `AUD`.

### 3. 📈 Interactive Technical Charting (`StockChart.tsx` & `indicators.ts`)
Menggunakan `lightweight-charts` v5 di dalam kartu orbit interaktif dengan fitur:
- **Dual Chart Mode**: Toggle instan antara grafik **Area** (garis emas `#F5B700` bergradasi) dan **Candlestick OHLC** (hijau `#10B981` / merah `#F43F5E`) lengkap dengan *crosshair readout* waktu dan harga `O / H / L / C`.
- **Moving Average Overlays**: Tombol toggle interaktif untuk menampilkan/menyembunyikan garis **SMA 20** (*Simple Moving Average* — kuning/amber) dan **EMA 50** (*Exponential Moving Average* — biru/cyan) langsung di atas grafik harga.
- **Live RSI (14) Signal Badge**: Perhitungan *Relative Strength Index* 14-periode menggunakan metode *Wilder's Smoothing* yang menampilkan nilai RSI terkini beserta badge status warna:
  - 🔴 **Overbought (`> 70`)** — Area jenuh beli (Merah).
  - 🟢 **Oversold (`< 30`)** — Area jenuh jual (Hijau).
  - 🔵 **Neutral (`30 – 70`)** — Zona momentum seimbang (Biru/Cyan).
- **Volume Histogram & Momentum Summary**: Menampilkan histogram volume transaksi di bagian bawah kanvas grafik serta ringkasan rasio volume rata-rata, sinyal tren MA (`▲ BULLISH`, `▼ BEARISH`, `◆ SIDEWAYS`), nilai `Min`, `Maks`, dan `Volatilitas` untuk 5 *timeframe* (`1D`, `1W`, `1M`, `1Y`, `ALL`).

### 4. 🧱 Bento Grid Fundamentals (`BentoFundamentals.tsx`)
Enam kartu metrik fundamental & statistik pasar yang dihidrasi secara dinamis dari data *real-time*:
1. **Rentang Harga Harian (24H Range)**: *Progress bar* posisi harga saat ini terhadap *Low* dan *High* harian beserta persentase *spread*.
2. **Rentang 52-Minggu (52W High/Low)**: Indikator visual posisi harga terhadap *Support* dan *Resistance* tahunan.
3. **Volume Transaksi Harian & Likuiditas**: Konversi otomatis ke satuan **Lot BEI** (`Volume / 100`) untuk saham Indonesia dan estimasi nilai *turnover* transaksi.
4. **Harga Pembukaan & Penutupan Sebelumnya**: Perbandingan harga *Open* sesi berjalan terhadap *Previous Close*.
5. **Estimasi Kapitalisasi & Valuasi**: Klasifikasi *Mega-Cap / Large-Cap*, rasio `P/E`, dan *Dividend Yield*.
6. **Profil Volatilitas & Beta Pasar**: Indikator sensitivitas risiko (`Defensif`, `Moderat`, `High Beta`) beserta ayunan rentang tahunan.

### 5. ⚖️ Head-to-Head Stock Comparison & IDX Lot Calculator (`CompareAndSimulator.tsx`)
- **Head-to-Head Return Comparison**: Membandingkan performa persentase *return* (`%`) dua saham secara berdampingan pada satu kanvas grafik yang ternormalisasi (contoh: `BMRI` vs `BBCA` atau `NVDA` vs `AAPL`), lengkap dengan pencarian emiten pembanding bebas dan indikator selisih *outperformance/underperformance*.
- **Smart Investment & IDX Lot Calculator**:
  - Jika saham aktif berasal dari **BEI / IDX (`.JK`)**, kalkulator otomatis menggunakan satuan **Lot (`1 Lot = 100 Lembar`)**.
  - Jika saham berasal dari bursa AS/Global/Kripto, kalkulator menggunakan satuan **Unit / Lembar**.
  - Dilengkapi slider simulasi **Target Profit (`+1%` s/d `+100%`)** untuk menghitung proyeksi nilai akhir portofolio dan estimasi keuntungan bersih.

### 6. 📡 Live Global Ticker Tape, Watchlist Drawer & Market News Feed
- **Global Ticker Tape (`GlobalTickerTape.tsx`)**: Baris *marquee* bergerak di bagian atas layar yang tersinkronisasi 100% dengan state harga kartu utama (dimulai dengan ticker `BBCA (IDX)`).
- **Persistent Watchlist (`WatchlistDrawer.tsx`)**: Simpan saham favorit ke dalam *slide-out drawer* yang tersimpan permanen di `localStorage`.
- **Live Financial News (`MarketNewsSection.tsx`)**: Menampilkan kartu berita terkini terkait emiten yang sedang dianalisis lengkap dengan judul, nama penerbit, waktu rilis relatif, tag ticker terkait, dan tautan langsung ke artikel sumber.

### 7. 💼 Multi-Asset Portfolio, Risk Rebalancing & Backup Suite (`PortfolioDrawer.tsx`, `PortfolioAllocationPanel.tsx`, `PortfolioSummaryCard.tsx` & `portfolio.ts`)
- **Home Portfolio Overview Widget (`PortfolioSummaryCard.tsx`)**: Menampilkan ringkasan cepat Total Ekuitas (IDR), Floating PnL, bar alokasi, dan chip aset langsung di halaman utama.
- **Risk Allocation & Rebalancing (`PortfolioAllocationPanel.tsx`)**: Pilih profil risiko (**Moderate**, **Volatile**, **Aggressive**) untuk mengevaluasi bobot aktual vs target kelas aset (`IDX`, `US / Global`, `CRYPTO`), skor keselarasan, status *Overweight / Underweight*, serta rekomendasi nominal rebalancing dalam IDR.
- **Auto-IDR FX Valuation & Category Filter**: Menghitung nilai ekuitas lintas mata uang (`IDR`, `USD`, `AUD`, `KRW`) ke ekuivalen `IDR`, dilengkapi tab filter kategori aset (`ALL`, `IDX`, `US / Global`, `CRYPTO`) beserta subtotal per kategori.
- **Backup Export (JSON/CSV) & Restore Import (JSON)**: Mendukung ekspor laporan portofolio ke **JSON/CSV** serta **Import JSON** tervalidasi skema dengan pilihan mode **Merge** (gabung rata-rata tertimbang) atau **Replace** (timpa penuh).

### 8. 🔔 Smart Price Alerts (`alerts.ts`, `WatchlistDrawer.tsx` & `HeaderNav.tsx`)
- **Target Buy & Target Sell Automation**: Buat target harga beli (`≤`) atau jual (`≥`) untuk emiten favorit yang dievaluasi secara *real-time* terhadap harga pasar aktif dan tersimpan di `localStorage`.
- **Live Notification Badge**: Header aplikasi (`HeaderNav.tsx`) otomatis menampilkan indikator notifikasi berdenyut (*bell badge*) beserta jumlah alert yang telah menyentuh harga target.

### 9. 🧾 Portfolio Transaction History & DCA Compounding Simulator (`transactions.ts`, `PortfolioDrawer.tsx` & `DcaSimulator.tsx`)
- **Automatic & Manual Transaction Log**: Mencatat riwayat `BUY`, `SELL`, dan `DIVIDEND` secara otomatis saat menambah/mengedit/menutup posisi maupun secara manual di tab **Riwayat Transaksi**, lengkap dengan konversi nilai `IDR`, filter tipe transaksi, ringkasan arus kas, dan ekspor **CSV**.
- **Dollar-Cost Averaging (DCA) Simulator**: Kalkulator nabung rutin interaktif dengan input modal awal (`IDR`), setoran bulanan (`IDR`), durasi `1–30` tahun, dan preset return (**Konservatif**, **Moderat**, **Agresif**, atau **Kustom**) beserta grafik pertumbuhan tahunan interaktif dan tabel *milestone*.

### 10. 🛡️ Production Resilience (`error.tsx`, `loading.tsx` & Actionable Empty States)
- **Graceful Error Boundary (`src/app/error.tsx`)**: Menangani *runtime error* secara aman dengan tampilan fallback bertema *Navy & Gold*, ringkasan diagnostik, dan tombol pemulihan **"Coba Lagi"**.
- **Consistent Loading Skeletons (`src/app/loading.tsx`)**: Menampilkan kerangka *loading* adaptif saat transisi halaman agar pengalaman pengguna tetap mulus.
- **Actionable Empty States**: Tampilan kondisi kosong pada `PortfolioDrawer` dan `WatchlistDrawer` dilengkapi tombol aksi cepat (*CTA*) untuk menambah aset/transaksi, memuat contoh demo, atau memasang *alert*.

### 11. ☁️ Supabase Authentication, Cloud Sync & Guest Mode Fallback (`AuthProvider.tsx`, `AuthModal.tsx`, `cloudSync.ts` & `supabase/schema.sql`)
- **Guest Mode Tanpa Hambatan**: Jika kredensial `.env.local` belum diisi, `isSupabaseConfigured()` otomatis menjaga aplikasi berjalan mulus dalam **Guest Mode (Lokal)** berbasis `localStorage` tanpa error.
- **Email & GitHub OAuth**: Login/registrasi akun lewat modal responsif `AuthModal` lengkap dengan indikator status **Guest (Lokal)** vs **Cloud Synced** pada `HeaderNav`.
- **PostgreSQL Cloud Sync + RLS**: Sinkronisasi real-time portofolio, riwayat transaksi, watchlist, smart price alerts, dan preferensi profil risiko dengan isolasi keamanan Row Level Security (`auth.uid() = user_id`).
- **Migrasi Data Lokal ke Cloud**: Banner interaktif di `PortfolioDrawer` untuk mengunggah data `localStorage` ke akun Supabase dengan deduplikasi otomatis.

### 12. 📱 Progressive Web App (PWA), Categorized News Feed & GitHub Actions CI (`manifest.ts`, `sw.js`, `MarketNewsSection.tsx` & `ci.yml`)
- **Installable Mobile PWA**: Web App Manifest (`standalone`), ikon vektor Navy & Gold (`public/icons/`), dukungan `appleWebApp`, serta Service Worker aman (`public/sw.js`) yang otomatis hanya aktif di mode produksi tanpa mengganggu hot-reload maupun API/Supabase.
- **Categorized Market News Feed**: Filter topik berita (**All**, **IDX**, **US / Global**, **Crypto**) lengkap dengan badge kategori, banner informasi fallback saat offline, dan *empty state* interaktif.
- **Automated CI/CD Pipeline**: Workflow GitHub Actions (`.github/workflows/ci.yml`) yang otomatis memverifikasi `npx tsc --noEmit`, `npm test`, dan `npm run build` di setiap *push* dan *pull request* ke cabang `main`.

---

## 🖼️ Application Preview

> Letakkan tangkapan layar aplikasi pada folder [`docs/screenshots/`](./docs/screenshots/README.md) menggunakan nama berkas berikut agar galeri portofolio tampil utuh di GitHub:

| Landing Page (`/`) — Home & Portfolio Widget | Market Terminal (`/market`) — OHLC Chart & Indicators |
| :---: | :---: |
| ![Landing Page Preview](./docs/screenshots/landing-home.png) | ![Market Terminal Preview](./docs/screenshots/market-terminal.png) |
| *Hero Quick Search, PortfolioSummaryCard, Live Market Snapshot & Platform Capabilities* | *Candlestick/Area Chart + SMA 20, EMA 50, RSI 14, Bento Fundamentals & Market News* |

| Multi-Asset Portfolio, Rebalancing & Transaction Log | DCA Investment Simulator & Mobile PWA |
| :---: | :---: |
| ![Portfolio & Rebalancing Preview](./docs/screenshots/portfolio-rebalancing.png) | ![DCA Simulator Preview](./docs/screenshots/dca-simulator.png) |
| *Auto-IDR FX Valuation, Risk Profile Rebalancing, JSON Backup & Cloud Sync Migration* | *1–30 Year Monthly Compounding Projection Chart & Installable Mobile PWA (`docs/screenshots/mobile-pwa.png`)* |

---

## 🛠 Technology Stack

Seluruh teknologi dan *library* berikut terkonfigurasi secara nyata di dalam [`package.json`](./package.json):

| Kategori | Teknologi / Library | Versi | Kegunaan Utama |
| :--- | :--- | :--- | :--- |
| **Core Framework** | [Next.js (App Router)](https://nextjs.org/) | `^14.2.16` | Server/Client rendering, routing (`/` & `/market`), dan Server API Routes |
| **UI Library** | [React](https://react.dev/) & `react-dom` | `^18.3.1` | Arsitektur komponen deklaratif dan manajemen *state* reaktif |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `^5.6.3` | Keamanan tipe statis (*strict typing*) untuk model data & kalkulasi indikator |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | `^3.4.14` | Desain *Dark-Mode Navy & Gold*, *glassmorphism*, dan *responsive grid* |
| **Financial Charting** | [Lightweight Charts](https://www.tradingview.com/lightweight-charts/) | `^5.3.0` | Rendering kanvas HTML5 untuk Area, Candlestick OHLC, Line (SMA/EMA), & Histogram Volume |
| **Animation** | [Framer Motion](https://www.framer.com/motion/) | `^11.11.10` | Animasi transisi ticker, *orbital rings*, dan interaksi *hover* kartu |
| **Iconography** | [Lucide React](https://lucide.dev/) | `^0.453.0` | Ikon vektor modern untuk indikator finansial dan navigasi |
| **Class Utilities** | `clsx` & `tailwind-merge` | `^2.1.1` / `^2.5.4` | Penggabungan *class* Tailwind CSS secara dinamis dan bebas konflik |
| **Testing** | [Vitest](https://vitest.dev/) | `^2.1.9` | Automated unit testing cepat dengan dukungan path alias TypeScript (`@/*`) |
| **Auth & Cloud Sync** | [Supabase](https://supabase.com/) (`@supabase/supabase-js` & `@supabase/ssr`) | `Latest` | Autentikasi Email/GitHub, PostgreSQL Cloud Sync, & Row Level Security (opsional — aman di Guest Mode) |

---

## 📁 Project Structure

Struktur direktori proyek saat ini:

```text
Market.Tracker/
├── .github/
│   └── workflows/
│       └── ci.yml                    # GitHub Actions CI: TypeScript check, Vitest, & Next.js production build
├── docs/
│   └── screenshots/
│       └── README.md                 # Panduan penamaan tangkapan layar showcase aplikasi
├── public/
│   ├── icons/
│   │   ├── icon.svg                  # Ikon PWA vektor Dark-Mode Navy & Gold (any)
│   │   └── icon-maskable.svg         # Ikon PWA maskable untuk Android / iOS home screen
│   └── sw.js                         # Service Worker ringan & aman (skip /api, /auth, & HMR)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── search/
│   │   │   │   └── route.ts          # Proxy API pencarian global & berita Yahoo Finance v1 (prioritas .JK)
│   │   │   └── stock/
│   │   │       └── route.ts          # Proxy API Yahoo Finance v8 Chart (OHLC, metadata, & live ticker tape)
│   │   ├── auth/
│   │   │   └── callback/
│   │   │       └── route.ts          # Callback OAuth & konfirmasi email Supabase (@supabase/ssr)
│   │   ├── market/
│   │   │   ├── layout.tsx            # Metadata SEO & OpenGraph spesifik untuk halaman Market Terminal
│   │   │   └── page.tsx              # Route Market Terminal (/market) dengan dukungan ?ticker=SYMBOL
│   │   ├── error.tsx                 # Client Error Boundary dengan fallback UI & tombol pemulihan "Coba Lagi"
│   │   ├── globals.css               # Konfigurasi dasar Tailwind, custom scrollbar, & animasi marquee/glow
│   │   ├── layout.tsx                # Root layout, SEO/OpenGraph/Twitter/PWA Metadata, Viewport, & AuthProvider
│   │   ├── loading.tsx               # Route loading skeleton konsisten dengan tema Dark-Mode Navy & Gold
│   │   ├── manifest.ts               # Web App Manifest PWA (standalone, tema Navy & Gold, shortcuts)
│   │   ├── page.tsx                  # Route Home / Landing Page (/) bergaya Fintech Modern
│   │   ├── robots.ts                 # Next.js Metadata API generator untuk robots.txt
│   │   └── sitemap.ts                # Next.js Metadata API generator untuk sitemap.xml
│   ├── components/
│   │   ├── ApiSettingsModal.tsx      # Modal informasi status koneksi Yahoo Finance v8 & refresh manual
│   │   ├── AuthModal.tsx             # Modal login/register Email & GitHub OAuth + informasi Guest Mode
│   │   ├── AuthProvider.tsx          # Context & hook useAuth() pemantau sesi Supabase real-time
│   │   ├── BentoFundamentals.tsx     # Seksi 02/04: 6 kartu Bento metrik fundamental & statistik perdagangan
│   │   ├── CompareAndSimulator.tsx   # Seksi 03/04: Grafik komparasi return 2 saham & Kalkulator Lot Pintar
│   │   ├── DcaSimulator.tsx          # Kalkulator simulasi nabung rutin (DCA) & grafik compounding 1–30 tahun
│   │   ├── Footer.tsx                # Footer aplikasi dengan informasi bursa & disclaimer investasi
│   │   ├── GlobalTickerTape.tsx      # Baris marquee harga saham real-time di bagian atas halaman
│   │   ├── HeaderNav.tsx             # Navigasi utama (Home vs Terminal, Search Cmd+K, 01-04 Nav, Watchlist)
│   │   ├── HeroSection.tsx           # Seksi 01/04: Identitas emiten, Intelligence Brief, & Kartu Orbit
│   │   ├── LandingSection.tsx        # Komponen utama Landing Page (Hero, Live Snapshot, Platform Capabilities)
│   │   ├── MarketExplorer.tsx        # Eksplorasi saham dengan filter regional (ALL, IDX, US, KRX, ASX, CRYPTO)
│   │   ├── MarketNewsSection.tsx     # Seksi 04/04: Daftar kartu berita pasar terkini untuk saham aktif
│   │   ├── PortfolioAllocationPanel.tsx # Panel visualisasi profil risiko (Moderate/Volatile/Aggressive) & rebalancing
│   │   ├── PortfolioDrawer.tsx       # Slide-over drawer portofolio, Riwayat Transaksi, filter, & Export/Import JSON
│   │   ├── PortfolioSummaryCard.tsx  # Widget ringkasan ekuitas portofolio & PnL cepat di halaman beranda
│   │   ├── PwaRegistrar.tsx          # Registrasi Service Worker produksi (otomatis nonaktif di dev HMR)
│   │   ├── StockChart.tsx            # Komponen grafik lightweight-charts (Area, Candle, SMA 20, EMA 50, RSI 14)
│   │   └── WatchlistDrawer.tsx       # Panel slide-out daftar pantauan saham & Smart Price Alerts (Target Buy/Sell)
│   ├── data/
│   │   └── mockStocks.ts             # Data baseline deterministik 12 saham global & konfigurasi awal Ticker Tape
│   ├── lib/
│   │   ├── __tests__/                # Automated unit tests Vitest (portfolio, alerts, transactions, dca, cloudSync, news)
│   │   ├── supabase/
│   │   │   ├── client.ts             # Browser client Supabase & guard isSupabaseConfigured()
│   │   │   └── server.ts             # Server client Supabase (@supabase/ssr) berbasis Next.js cookies()
│   │   ├── alerts.ts                 # Engine manajemen & evaluasi Smart Price Alerts (localStorage)
│   │   ├── cloudSync.ts              # Lapisan pull/push Supabase, mapper payload, & migrasi data lokal
│   │   ├── dca.ts                    # Pure calculation helper simulasi nabung rutin (DCA) & compounding
│   │   ├── indicators.ts             # Pure functions kalkulasi teknikal: calculateSMA, calculateEMA, calculateRSI
│   │   ├── news.ts                   # Helper klasifikasi topik berita (All/IDX/Global/Crypto), search, & fallback aman
│   │   ├── portfolio.ts              # Engine kalkulasi portofolio, FX IDR, rebalancing risiko, & Export/Import JSON
│   │   ├── site.ts                   # Resolver canonical site URL aman (Vercel Production/Preview & lokal)
│   │   ├── transactions.ts           # Helper riwayat transaksi (BUY/SELL/DIVIDEND), filter, & ekspor CSV
│   │   └── utils.ts                  # Formatter mata uang, pembulatan IDR/KRW, & generator Dynamic Insight
│   └── types/
│       └── stock.ts                  # Definisi interface TypeScript (StockData, PortfolioItem, Transaction, DCA, Alert)
├── supabase/
│   └── schema.sql                    # Skema PostgreSQL 5 tabel + index + kebijakan Row Level Security (RLS)
├── .env.example                      # Template variabel environment Supabase (opsional untuk Cloud Sync)
├── CHANGELOG.md                      # Catatan riwayat rilis versi v1.0.0 hingga v2.1.0
├── next.config.mjs                   # Konfigurasi Next.js (transpilePackages: lightweight-charts & fancy-canvas)
├── package.json                      # Metadata proyek, scripts (dev/build/test), dan daftar dependencies
├── postcss.config.js                 # Konfigurasi PostCSS & Autoprefixer
├── tailwind.config.js                # Konfigurasi tema warna Navy/Gold, font, dan shadow kustom
├── tsconfig.json                     # Konfigurasi kompilator TypeScript & path alias (@/*)
└── vitest.config.ts                  # Konfigurasi Vitest dengan dukungan alias @/*
```

---

## 🚀 Installation & Setup

### Prasyarat
- **Node.js** versi `18.17.0` atau lebih baru (direkomendasikan Node.js 20 LTS).
- **npm** (bawaan Node.js).
- Tidak memerlukan API key berbayar untuk data pasar; konfigurasi Supabase bersifat **opsional** (aplikasi otomatis berjalan penuh dalam **Guest Mode** bila `.env.local` belum diisi).

### Langkah Instalasi

1. **Clone repositori ini:**
   ```bash
   git clone https://github.com/ilhaammm18/Market.Tracker.git
   cd Market.Tracker
   ```

2. **Instal seluruh *dependencies*:**
   ```bash
   npm install
   ```

3. **Jalankan *development server*:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) untuk melihat **Landing Page** atau akses langsung [http://localhost:3000/market](http://localhost:3000/market) untuk membuka **Market Terminal**.

4. **Verifikasi Unit Test, Tipe TypeScript & Build Produksi:**
   ```bash
   # Jalankan seluruh automated unit test (Vitest)
   npm test

   # Jalankan Vitest dalam mode watch saat pengembangan
   npm run test:watch

   # Cek validitas tipe TypeScript (0 error)
   npx tsc --noEmit

   # Buat build produksi yang teroptimasi
   npm run build

   # Jalankan server produksi
   npm start
   ```

5. **Konfigurasi Supabase untuk Autentikasi & Cloud Sync (Opsional):**
   - Buat proyek gratis di [Supabase Dashboard](https://supabase.com/dashboard).
   - Buka **SQL Editor**, salin seluruh isi berkas [`supabase/schema.sql`](./supabase/schema.sql), lalu jalankan (*Run*) untuk membuat 5 tabel (`portfolio_positions`, `transactions`, `watchlists`, `price_alerts`, `user_preferences`) lengkap dengan kebijakan **Row Level Security (RLS)**.
   - Salin `.env.example` menjadi `.env.local` lalu isi:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-public-key
     ```
   - Di Supabase **Authentication → Providers**, aktifkan **Email** dan (opsional) **GitHub OAuth**, lalu tambahkan `http://localhost:3000/auth/callback` ke daftar **Redirect URLs**.
   - Mulai ulang server (`npm run dev`), klik tombol **Guest (Lokal)** di header untuk masuk, lalu gunakan banner **Migrasi Data Lokal ke Cloud** di `PortfolioDrawer` untuk mengunggah data lokal Anda.

---

## ☁️ Deploy to Vercel

**Market.Tracker** dirancang *production-ready* untuk langsung di-deploy ke **Vercel** — baik dalam **Guest Mode** (tanpa environment variable) maupun dengan **Supabase Cloud Sync**:

1. Buka [Vercel Dashboard](https://vercel.com/new) dan impor repositori GitHub `ilhaammm18/Market.Tracker`.
2. Biarkan konfigurasi bawaan Next.js (*Build Command:* `npm run build`, *Output Directory:* `.next`).
3. *(Opsional untuk Cloud Sync)* Tambahkan Environment Variables pada **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (contoh: `https://market-tracker.vercel.app`)
4. Klik **Deploy**. Setelah domain produksi aktif, tambahkan `https://<domain-vercel-anda>/auth/callback` ke daftar **Redirect URLs** di Supabase Authentication agar login Email & GitHub OAuth berjalan lancar.

---

## 🧪 Testing & Quality Assurance

Seluruh modul logika inti dilindungi oleh *automated unit tests* berbasis **Vitest** dan diverifikasi otomatis oleh **GitHub Actions CI** (`.github/workflows/ci.yml`):

```bash
# 1. Jalankan seluruh unit test (portfolio, alerts, transactions, dca, cloudSync, news)
npm test

# 2. Mode watch saat pengembangan
npm run test:watch

# 3. Verifikasi strict TypeScript (0 error)
npx tsc --noEmit

# 4. Verifikasi production build Next.js
npm run build
```

---

## 📖 How to Use

1. **Eksplorasi dari Landing Page (`/`)**:
   - Gunakan kotak pencarian di bagian Hero atau klik salah satu chip cepat (`BBCA`, `BMRI`, `NVDA`, `AAPL`, `BTC-USD`) untuk langsung membuka analisis emiten tersebut di halaman `/market?ticker=SYMBOL`.
   - Klik salah satu dari 4 kartu pada seksi **Live Market Snapshot** untuk melihat grafik penuh dan indikator teknikalnya.
2. **Pencarian Saham Global Tanpa Batas (`Ctrl + K` / `Cmd + K`)**:
   - Tekan `Ctrl + K` dari halaman mana pun untuk membuka modal pencarian global.
   - Ketik 4 huruf kode saham Indonesia (misal: `BBRI`, `ANTM`, `BREN`, `TLKM`, `GOTO`) — sistem secara otomatis memprioritaskan emiten **BEI (`.JK`)** di urutan teratas, sekaligus menampilkan saham global dari `NASDAQ`, `NYSE`, `KRX`, `ASX`, maupun `CRYPTO`.
3. **Membaca Grafik & Indikator Teknikal (`01 / 04 — OVERVIEW`)**:
   - Pada Kartu Orbit di sebelah kanan, pilih *timeframe* (`1D`, `1W`, `1M`, `1Y`, `ALL`) dan ganti mode tampilan antara **Area** atau **Candle (OHLC)**.
   - Klik tombol **SMA 20** (kuning/amber) dan **EMA 50** (biru/cyan) untuk menampilkan garis *Moving Average* di atas grafik.
   - Perhatikan badge **RSI (14)** di kanan atas grafik untuk mendeteksi kondisi *Overbought* (`> 70`), *Oversold* (`< 30`), atau *Neutral*, serta amati bar distribusi volume dan sinyal *Momentum MA* di bagian bawah kartu.
4. **Komparasi Saham & Kalkulator Lot BEI (`03 / 04 — COMPARE & SIMULATOR`)**:
   - Gunakan navigasi cepat di header kanan atas (`01`–`04`) untuk melompat ke seksi **03 — COMPARE & SIMULATOR**.
   - Pilih saham pembanding kedua untuk melihat grafik perbandingan *return* (`%`) secara *head-to-head*.
   - Di panel sebelah kanan, masukkan jumlah **Lot** (otomatis `1 Lot = 100 Lembar` untuk saham `.JK`) atau jumlah **Unit**, lalu geser *slider* **Simulasi Target Profit** untuk menghitung estimasi nilai investasi Anda.

---

## 🔌 Data Sources & Architecture

### 1. Server-Side Yahoo Finance v8 Chart Proxy (`/api/stock`)
- Menghubungi endpoint resmi `https://query1.finance.yahoo.com/v8/finance/chart/{symbol}` dari sisi server Next.js dengan header `User-Agent` standar sehingga bebas dari kendala blokir CORS di browser.
- Melakukan normalisasi simbol otomatis (menambahkan `.JK` untuk ticker saham Indonesia, `.KS` untuk Korea, `.AX` untuk Australia, dan `-USD` untuk kripto).
- Mengekstrak harga pasar reguler, *previous close*, *day high/low*, *52-week high/low*, volume transaksi, deret historis OHLC + volume, serta status pasar asli (`REGULAR`, `CLOSED`, `PRE`, `POST`).
- Saat pasar sedang tutup (`marketState !== "REGULAR"`), aplikasi menampilkan badge **`MARKET CLOSED · HARGA PENUTUPAN RESMI`** dan menghentikan *polling* yang tidak perlu.

### 2. Parallel IDX-Priority Search & News Proxy (`/api/search`)
- Menghubungi `https://query2.finance.yahoo.com/v1/finance/search` dengan *debounce* 300ms di sisi klien.
- Jika pengguna mengetik kueri 4 huruf (pola ticker BEI), route melakukan pencarian paralel dengan akhiran `.JK` agar saham Bursa Efek Indonesia selalu tampil di peringkat teratas.
- Mengekstrak daftar berita terbaru (`news`) lengkap dengan metadata penerbit dan waktu rilis untuk ditampilkan pada seksi `04 / 04 — MARKET NEWS`.

### 3. Resilient Deterministic Fallback (`src/data/mockStocks.ts`)
- Apabila jaringan lokal sedang *offline* atau koneksi ke server Yahoo Finance mengalami pembatasan (*rate-limit*), sistem secara mulus beralih ke profil data deterministik di `src/data/mockStocks.ts` (tanpa angka acak `Math.random()`) sehingga antarmuka, grafik, dan indikator teknikal tetap berfungsi 100% tanpa *crash*.

---

## 🗺️ Future Roadmap

- [x] **Multi-Asset Portfolio PnL Tracker**: Pencatatan transaksi beli/jual multi-mata uang dengan kalkulasi *Average Price*, *Unrealized PnL*, filter kategori, dan ekspor/impor JSON & CSV.
- [x] **Mobile-First Responsive UI & Home Portfolio Widget**: Optimasi *touch-target*, tinggi grafik adaptif di layar ponsel, serta widget ringkasan portofolio di beranda.
- [x] **Risk Allocation, Rebalancing & Smart Price Alerts**: Analisis deviasi profil risiko (*Moderate*, *Volatile*, *Aggressive*), saran nominal rebalancing IDR, serta notifikasi target harga beli/jual otomatis.
- [x] **Transaction History Log, DCA Investment Simulator & Production Resilience**: Pencatatan transaksi otomatis (`BUY`/`SELL`/`DIVIDEND`) + ekspor CSV, simulator nabung rutin (DCA) 1–30 tahun dengan grafik pertumbuhan, *Error Boundary*, *Loading Skeletons*, dan *Empty States* interaktif.
- [x] **Automated Unit Testing (Vitest), SEO Metadata & Accessibility Polish**: Unit test terotomasi untuk logika portofolio, alerts, transaksi, dan DCA; OpenGraph/Twitter/Sitemap/Robots metadata; serta audit a11y (`aria-label`, `role="dialog"`, tombol `Escape`) dan optimasi memoization render.
- [x] **Cloud Sync & Multi-Device Auth**: Autentikasi Email & GitHub OAuth via Supabase, sinkronisasi *Portfolio*, *Transactions*, *Watchlist*, *Price Alerts*, dan *Risk Profile* dengan PostgreSQL RLS, *Guest Mode Fallback*, serta *Local-to-Cloud Migration*.
- [x] **Progressive Web App (PWA), Categorized News Feed & GitHub Actions CI**: Dukungan installable PWA (`manifest.ts`, `sw.js`, SVG icons), filter topik berita pasar (`All`, `IDX`, `US / Global`, `Crypto`) + fallback informatif, dan pipeline CI otomatis (`tsc`, `vitest`, `next build`).
- [ ] **Enhanced Global Command Palette (`Ctrl+K`)**: Aksi cepat melalui keyboard untuk mengganti *timeframe*, mengaktifkan indikator SMA/EMA, dan menavigasi seksi halaman.
- [ ] **Additional Technical Oscillators**: Penambahan indikator *Bollinger Bands (20, 2)* dan *MACD (12, 26, 9)* pada kanvas `lightweight-charts`.

---

## 🤝 Contributing & Author

Kontribusi, laporan *bug*, dan saran fitur baru sangat terbuka! Silakan lakukan *fork* pada repositori ini, buat *feature branch* baru (`git checkout -b feature/AmazingFeature`), lakukan *commit* perubahan Anda, dan ajukan *Pull Request*.

### Author
**Muhammad Nur Ilham**
- GitHub: [@ilhaammm18](https://github.com/ilhaammm18)
- Repository: [https://github.com/ilhaammm18/Market.Tracker.git](https://github.com/ilhaammm18/Market.Tracker.git)

---

## ⚠️ Disclaimer

> Aplikasi **Market.Tracker** dibuat untuk tujuan **edukasi, riset teknikal/fundamental, dan demonstrasi portofolio rekayasa perangkat lunak**. Seluruh informasi dan indikator yang ditampilkan **bukan** merupakan saran keuangan atau ajakan membeli/menjual efek. Keputusan investasi sepenuhnya berada di tangan pengguna.

---

<div align="center">
  <b>MIT License © 2026 Muhammad Nur Ilham (@ilhaammm18)</b>
</div>
