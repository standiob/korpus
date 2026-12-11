import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { Montserrat, Open_Sans, Raleway } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import CookieConsent from "@/components/CookieConsent";
import { SITE_NAME, SITE_URL, organizationLd } from "@/lib/seo";
import "./globals.css";

const raleway = Raleway({ variable: "--font-raleway", subsets: ["latin", "latin-ext"] });
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
});
const openSans = Open_Sans({ variable: "--font-open-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} - Przewodnik po przygodach w Wielkopolsce`,
    template: `%s - ${SITE_NAME}`,
  },
  description:
    "Złotowski Korpus Ekspedycyjny — stowarzyszenie organizujące rajdy, spływy kajakowe, gry terenowe i wycieczki w Krajnie. Zapisy i płatności online.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "pl_PL" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#663300" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const analyticsSrc = process.env.NEXT_PUBLIC_ANALYTICS_SRC;
  const analyticsDomain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN;

  return (
    <html
      lang="pl"
      className={`${raleway.variable} ${montserrat.variable} ${openSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-screen flex-col">
        <JsonLd data={organizationLd()} />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <CookieConsent />
        {analyticsSrc && analyticsDomain && (
          <Script src={analyticsSrc} data-domain={analyticsDomain} strategy="afterInteractive" />
        )}
      </body>
    </html>
  );
}
