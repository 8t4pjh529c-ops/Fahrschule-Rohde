import type { Metadata, Viewport } from "next";
import { Anton, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import { OverlayProvider } from "@/components/OverlayProvider";
import { LocalBusinessJsonLd } from "@/components/LocalBusinessJsonLd";
import { SiteContentProvider } from "@/components/SiteContentProvider";
import { SiteChrome } from "@/components/SiteChrome";
import { getSiteContent } from "@/lib/site-content";
import { getSiteUrl } from "@/lib/site-url";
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

export async function generateMetadata(): Promise<Metadata> {
  const { schoolInfo, branch, licenseClasses } = await getSiteContent();
  const pkwPrice =
    licenseClasses.find((c) => c.category === "pkw")?.lessonPrice ?? 75;
  const fullAddress = `${branch.street}, ${branch.postalCode} ${branch.city}`;
  const titleDefault = `${schoolInfo.name} — Deine Fahrschule in ${branch.shortName}`;
  const description = `${schoolInfo.name} in ${branch.shortName} (${fullAddress}): Persönliche 1:1-Ausbildung mit ${schoolInfo.owner} für PKW B, B197, BF17 (${pkwPrice} € / 45 Min.), Motorrad A/A2/A1/B196/AM, Anhänger BE/B96 & ASF.`;

  return {
    metadataBase: new URL(getSiteUrl()),
    alternates: {
      canonical: "/",
    },
    title: {
      default: titleDefault,
      template: `%s | ${schoolInfo.name}`,
    },
    description,
    keywords: [
      `Fahrschule ${branch.shortName}`,
      schoolInfo.name,
      "Fahrschule Rohde Leipzig",
      "Führerschein B197 Leipzig",
      `Fahrschule ${branch.postalCode} ${branch.city}`,
      "Motorradführerschein Leipzig",
      "Anhängerführerschein BE Leipzig",
    ],
    openGraph: {
      type: "website",
      locale: "de_DE",
      siteName: schoolInfo.name,
      title: titleDefault,
      description: `Persönliche 1:1-Fahrausbildung mit ${schoolInfo.owner} in ${branch.shortName} — PKW-Übungsstunde ${pkwPrice} € / 45 Min.`,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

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
