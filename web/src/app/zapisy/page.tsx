import Link from "next/link";
import EventCard from "@/components/EventCard";
import PageTitle from "@/components/PageTitle";
import { getUpcomingEvents } from "@/lib/strapi";
import { seo } from "@/lib/seo";

export const revalidate = 30;

export const metadata = seo({
  path: "/zapisy",
  title: "Zapisy",
  description: "Zapisy i płatności online na wydarzenia Złotowskiego Korpusu Ekspedycyjnego.",
});

export default async function ZapisyPage() {
  const events = await getUpcomingEvents();
  return (
    <>
      <PageTitle title="Zapisy" />
      <div className="mx-auto max-w-[1100px] px-4 py-12">
        {events.length === 0 ? (
          <p className="py-10 text-center text-ink/70">
            Obecnie nie prowadzimy zapisów. Zajrzyj na{" "}
            <Link href="/blog" className="text-sea underline">bloga</Link>, aby nie przegapić kolejnych wydarzeń.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e.documentId} event={e} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
