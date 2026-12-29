import { BRANCHES } from "@/data/driving-school";
import type { SiteContent } from "@/lib/site-data-schema";

export function LocalBusinessJsonLd({ content }: { content: SiteContent }) {
  const { schoolInfo, branch, licenseClasses } = content;
  const fallbackBranch = BRANCHES[0];
  const pkwLessonPrice =
    licenseClasses.find((item) => item.category === "pkw")?.lessonPrice ?? 75;
  const cleanWebsite = schoolInfo.website.replace(/^https?:\/\//, "");

  const schema = {
    "@context": "https://schema.org",
    "@type": "DrivingSchool",
    "@id": `https://${cleanWebsite}/#${fallbackBranch.id}`,
    name: branch.name,
    description: `${schoolInfo.name} in ${branch.shortName}: 1:1-Fahrausbildung (PKW ${pkwLessonPrice} € / 45 Min.) und 1-Wochen-Theorie-Ferienkurse in den Schulferien in Sachsen.`,
    priceRange: `PKW ${pkwLessonPrice} € / 45 Min.`,
    url: `https://${cleanWebsite}`,
    telephone: schoolInfo.phone,
    email: schoolInfo.email,
    founder: {
      "@type": "Person",
      name: schoolInfo.owner,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: branch.street,
      postalCode: branch.postalCode,
      addressLocality: branch.city,
      addressRegion: "Sachsen",
      addressCountry: "DE",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: fallbackBranch.coordinates.lat,
      longitude: fallbackBranch.coordinates.lng,
    },
    areaServed: [branch.shortName, branch.city, "Sachsen"],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}
