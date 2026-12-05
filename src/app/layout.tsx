import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KRONOS FITNESS FIELD | Kanpur's Premier Raw Iron Battleground",
  description:
    "No excuses. Raw iron, hardcore discipline, and relentless strength at KRONOS Fitness Field, 270 Bhaba Nagar, Sanigawan Rd, Kanpur. Open 5:00 AM - 10:00 PM.",
  keywords: [
    "KRONOS Fitness Field",
    "Kanpur Gym",
    "Hardcore Gym Kanpur",
    "Powerlifting Kanpur",
    "Bodybuilding Sanigawan Road",
    "Raw Iron Gym",
  ],
  authors: [{ name: "KRONOS Fitness Field" }],
  openGraph: {
    title: "KRONOS FITNESS FIELD | Forge Your Inner Titan",
    description: "Raw iron, hardcore discipline, and relentless strength in Kanpur.",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#050506",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:wght@400;500;600;700;800;900&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#050506] text-[#f5f3ee] font-body antialiased selection:bg-[#d4af37] selection:text-black overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
