import type { Metadata, Viewport } from "next";
import { Albert_Sans, Bagel_Fat_One } from "next/font/google";
import "./globals.css";

const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel" });
const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert" });

export const metadata: Metadata = {
  title: "Krimsel, build your own shelf",
  description: "A shelf you put together yourself, part by part, in 3D.",
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#eec2b7" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${bagel.variable} ${albert.variable}`}>{children}</body>
    </html>
  );
}
