import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PawStay | Find trusted pet boarding across England",
  description:
    "Discover pet boarding options across England. Explore dog boarding, cat boarding and home boarding services, and connect directly with providers.",
  applicationName: "PawStay",
  metadataBase: new URL("https://pawstay.co.uk")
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