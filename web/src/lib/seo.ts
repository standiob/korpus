import type { Metadata } from "next";
import { ORG } from "./site";

/** Bazowy URL serwisu (bez końcowego ukośnika). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://korpus.com.pl").replace(
  /\/+$/,
  ""
);

export const SITE_NAME = "Złotowski Korpus Ekspedycyjny";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/brand/logo-zke-kolo.png`;

interface SeoOptions {
  path: string;
  title?: string;
  titleAbsolute?: string;
  description?: string;
  index?: boolean;
  ogType?: "website" | "article";
  images?: string[];
}

export function seo(opts: SeoOptions): Metadata {
  const { path, title, titleAbsolute, description, index = true, ogType = "website", images } =
    opts;
  const ogTitle = titleAbsolute ?? title ?? SITE_NAME;
  return {
    title: titleAbsolute ? { absolute: titleAbsolute } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: ogType,
      url: path,
      title: ogTitle,
      description,
      siteName: SITE_NAME,
      locale: "pl_PL",
      images: images?.length ? images : [DEFAULT_OG_IMAGE],
    },
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: ORG.name,
    url: SITE_URL,
    logo: DEFAULT_OG_IMAGE,
    taxID: ORG.nip,
    address: {
      "@type": "PostalAddress",
      streetAddress: ORG.street.replace(/^ul\.\s*/, "ul. "),
      postalCode: ORG.postal.split(" ")[0],
      addressLocality: "Złotów",
      addressCountry: "PL",
    },
    sameAs: [ORG.facebook, ORG.youtube],
  };
}

export function eventLd(input: {
  name: string;
  description?: string;
  startDate: string;
  endDate?: string;
  location?: string;
  image?: string | null;
  url: string;
  priceFromPln?: number;
  open: boolean;
}) {
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: input.name,
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate ?? input.startDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: input.image ?? DEFAULT_OG_IMAGE,
    url: input.url,
    organizer: { "@type": "Organization", name: ORG.name, url: SITE_URL },
  };
  if (input.location) {
    ld.location = { "@type": "Place", name: input.location, address: input.location };
  }
  if (typeof input.priceFromPln === "number") {
    ld.offers = {
      "@type": "Offer",
      price: input.priceFromPln.toFixed(2),
      priceCurrency: "PLN",
      availability: input.open ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      url: input.url,
    };
  }
  return ld;
}
