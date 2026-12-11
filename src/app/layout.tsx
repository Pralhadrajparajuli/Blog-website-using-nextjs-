import Header from "./Header";
import Footer from "./Footer";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Insight Hub — Stories for the curious",
  description:
    "A journal for curious minds. Thoughtful reads on creativity, culture, and making a little more of the everyday.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className="motion-reduce:scroll-auto"
    >
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}