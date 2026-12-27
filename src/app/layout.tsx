import type { Metadata, Viewport } from "next";
import { Inter, Barlow_Condensed } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Headings and numbers: Barlow Condensed, the sports-broadcast face. The variable keeps its old name (--font-syne) so nothing that uses it has to change.
const syne = Barlow_Condensed({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.shiftup.club"),
  alternates: { canonical: "./" },
  title: { default: "SHIFTUP: From Grassroots to Greatness", template: "%s | SHIFTUP" },
  description: "SHIFTUP: From Grassroots to Greatness. Four pillars to help every grassroots cricketer get better: Player Analysis, Community, Wellness and Academy, for players and their clubs.",
  icons: {
    icon: [
      { url: "/brand/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/favicon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/brand/app-icon-1024.png", sizes: "1024x1024", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    siteName: "SHIFTUP",
    title: "SHIFTUP: From Grassroots to Greatness",
    description: "From Grassroots to Greatness.",
    type: "website",
    images: [{ url: "/brand/og-image-1200x630.png", width: 1200, height: 630, alt: "SHIFTUP: Greatness starts here." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SHIFTUP: From Grassroots to Greatness",
    description: "From Grassroots to Greatness.",
    images: ["/brand/og-image-1200x630.png"],
  },
};

export const viewport: Viewport = { themeColor: "#0A1024" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${syne.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster richColors position="top-right" theme="dark" />
      </body>
    </html>
  );
}
