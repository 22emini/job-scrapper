import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NaijaJobs — Find Entry-Level Jobs in Nigeria",
  description:
    "Discover thousands of entry-level job opportunities across Nigeria. Search, filter, and apply to the best jobs from top companies hiring now.",
  keywords:
    "Nigeria jobs, entry level jobs Nigeria, job search Nigeria, graduate jobs Nigeria",
  openGraph: {
    title: "NaijaJobs — Find Entry-Level Jobs in Nigeria",
    description:
      "Discover thousands of entry-level job opportunities across Nigeria.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
