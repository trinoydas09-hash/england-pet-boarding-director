import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://england-pet-boarding-directory.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PawStay | Pet boarding directory across England",
    template: "%s | PawStay"
  },
  description:
    "Discover pet boarding options across England. Explore dog boarding, cat boarding and home boarding services, and connect directly with providers.",
  applicationName: "PawStay",
  alternates: {
    canonical: "/"
  },
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: siteUrl,
    siteName: "PawStay",
    title: "PawStay | Pet boarding directory across England",
    description:
      "Discover pet boarding options across England and connect directly with pet boarding providers."
  },
  twitter: {
    card: "summary",
    title: "PawStay | Pet boarding directory across England",
    description:
      "Discover pet boarding options across England and connect directly with pet boarding providers."
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}