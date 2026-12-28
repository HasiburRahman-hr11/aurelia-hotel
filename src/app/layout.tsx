import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";

export const metadata: Metadata = {
  title: "AURELIA — Beyond the Ordinary | Luxury Hotel & Sanctuary",
  description:
    "Discover a new dimension of five-star luxury. Explore Aurelia's architectural suites, fine dining, infinity pool, thermal spa, and private concierge.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#090909] text-[#F4F0E8] antialiased selection:bg-[#C7A66A]/30 selection:text-[#F4F0E8]">
        <Navbar />
        <main className="min-h-screen">{children}</main>
      </body>
    </html>
  );
}
