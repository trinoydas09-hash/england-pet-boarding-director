import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Provider account",
  description: "Create or sign in to your PawStay provider account.",
  alternates: { canonical: "/auth" },
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    title: "Provider account | PawStay",
    description: "Create or sign in to your PawStay provider account.",
    url: "/auth"
  },
  twitter: {
    card: "summary",
    title: "Provider account | PawStay",
    description: "Create or sign in to your PawStay provider account."
  }
};

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
