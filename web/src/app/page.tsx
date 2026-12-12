import Link from "next/link";
import CmsContent from "@/components/CmsContent";
import ContactForm from "@/components/ContactForm";
import EventCard from "@/components/EventCard";
import PostCard from "@/components/PostCard";
import { getPage, getPosts, getUpcomingEvents } from "@/lib/strapi";
import { seo } from "@/lib/seo";
import { ORG } from "@/lib/site";

export const revalidate = 60;

export const metadata = seo({
  path: "/",
  titleAbsolute: "Złotowski Korpus Ekspedycyjny - Przewodnik po przygodach w Wielkopolsce",
  description:
    "Rajdy, spływy kajakowe, gry terenowe, orienteering i wycieczki w Krajnie. Zapisz się na najbliższe wydarzenie Złotowskiego Korpusu Ekspedycyjnego.",
});

export default async function HomePage() {
  const [events, { posts }, home] = await Promise.all([
    getUpcomingEvents(6),
    getPosts({ pageSize: 3 }),
    getPage("strona-glowna"),
  ]);

  return (
    <>
      {/* Treść strony głównej z WordPressa (slider, kafelki, zespół); bez niej — baner domyślny. */}
      {home?.content ? (
        <section className="mx-auto max-w-[1100px] px-4 py-10">
          <h1 className="sr-only">{ORG.name}</h1>
          <CmsContent markdown={home.content} />
          {/* „Masz pytanie? Pytaj!” — w WordPressie był tu formularz Contact Form 7 */}
          <div id="kontakt" className="scroll-mt-28 pt-4">
            <ContactForm />
          </div>
        </section>
      ) : (
        <section className="bg-brown-dark text-white">
          <div className="mx-auto max-w-[1100px] px-4 py-16 text-center md:py-24">
            <p className="font-display text-sm font-semibold uppercase tracking-[3px] text-amber">
              Przewodnik po przygodach w Wielkopolsce
            </p>
            <h1 className="mt-4 font-display text-3xl font-bold uppercase tracking-[2px] md:text-5xl">
              {ORG.shortName}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-white/85">{ORG.about}</p>
            <Link href="/zapisy" className="mt-8 inline-block rounded bg-amber px-7 py-3 font-display font-bold tracking-[1px] text-ink transition-colors hover:bg-white">
              Zapisy na wydarzenia
            </Link>
          </div>
        </section>
      )}

      {/* Strona główna z WordPressa ma własne kafelki (m.in. Zapisy) — dodatkowe sekcje tylko bez niej. */}
      {!home?.content && events.length > 0 && (
        <section className="mx-auto max-w-[1100px] px-4 py-14">
          <h2 className="section-title text-center">Najbliższe wydarzenia</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e.documentId} event={e} />
            ))}
          </div>
        </section>
      )}

      {!home?.content && posts.length > 0 && (
        <section className="bg-sand">
          <div className="mx-auto max-w-[1100px] px-4 py-14">
            <h2 className="section-title text-center">Aktualności</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.documentId} post={p} />
              ))}
            </div>
            <p className="mt-8 text-center">
              <Link href="/blog" className="btn-primary">
                Wszystkie wpisy
              </Link>
            </p>
          </div>
        </section>
      )}
    </>
  );
}
