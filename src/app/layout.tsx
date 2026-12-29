import type { Metadata, Viewport } from "next";
import { Anton, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import { OverlayProvider } from "@/components/OverlayProvider";
import { LocalBusinessJsonLd } from "@/components/LocalBusinessJsonLd";
import { SiteContentProvider } from "@/components/SiteContentProvider";
import { SiteChrome } from "@/components/SiteChrome";
import { getSiteContent } from "@/lib/site-content";
import "./globals.css";

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#ECF0F1",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://fsr-leipzig.de"),
  title: {
    default:
      "Fahrschule Stefan Rohde — Deine Fahrschule in Leipzig-Engelsdorf",
    template: "%s | Fahrschule Stefan Rohde",
  },
  description:
    "Fahrschule Stefan Rohde in Leipzig-Engelsdorf (Engelsdorfer Str. 263, 04319 Leipzig): Persönliche 1:1-Ausbildung für PKW B, B197, BF17 (75 € / 45 Min.), Motorrad A/A2/A1/B196/AM, Anhänger BE/B96 & ASF.",
  keywords: [
    "Fahrschule Leipzig-Engelsdorf",
    "Fahrschule Stefan Rohde",
    "Fahrschule Rohde Leipzig",
    "Führerschein B197 Leipzig",
    "Fahrschule 04319 Leipzig",
    "Motorradführerschein Leipzig",
    "Anhängerführerschein BE Leipzig",
  ],
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: "Fahrschule Stefan Rohde",
    title:
      "Fahrschule Stefan Rohde — Deine Fahrschule in Leipzig-Engelsdorf",
    description:
      "Persönliche 1:1-Fahrausbildung mit Stefan Rohde in Leipzig-Engelsdorf — PKW-Übungsstunde 75 € / 45 Min.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteContent = await getSiteContent();

  return (
    <html
      lang="de"
      className={`${anton.variable} ${plusJakartaSans.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-[#ECF0F1] font-sans text-[#111111] antialiased selection:bg-[#FE7D21] selection:text-[#FFFFFF]">
        <LocalBusinessJsonLd content={siteContent} />
        <SiteContentProvider content={siteContent}>
          <MotionProvider>
            <OverlayProvider>
              <SiteChrome>{children}</SiteChrome>
            </OverlayProvider>
          </MotionProvider>
        </SiteContentProvider>
      </body>
    </html>
  );
}
