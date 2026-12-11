import Image from "next/image";
import Link from "next/link";
import type { KorpusEvent } from "@/lib/strapi";
import { mediaUrl } from "@/lib/strapi";
import { formatEventDate, minPriceGr, registrationState, STATE_LABEL } from "@/lib/events";
import { shortPln } from "@/lib/pricing";

/** Kafelek wydarzenia jak na /zapisy w korpus.com.pl: obraz, nazwa, cena za osobę, stan zapisów. */
export default function EventCard({ event }: { event: KorpusEvent }) {
  const img = mediaUrl(event.cover);
  const state = registrationState(event);
  const price = minPriceGr(event);
  const several = new Set(event.options.map((o) => o.price)).size > 1;

  return (
    <Link
      href={`/zapisy/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-sand">
        {img ? (
          <Image
            src={img}
            alt={event.cover?.alternativeText ?? event.title}
            fill
            sizes="(min-width: 1024px) 350px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Image src="/brand/logo-zke-kolo.png" alt="" width={100} height={95} className="opacity-40" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 text-center">
        <h3 className="font-display text-lg font-bold uppercase tracking-[1px] text-ink group-hover:text-sea">
          {event.title}
        </h3>
        <p className="mt-1 text-sm text-ink/70">{formatEventDate(event)}</p>
        {price !== null && (
          <p className="mt-3 font-display text-xl font-bold text-brown">
            {several ? "od " : ""}
            {shortPln(price)}/osobę
          </p>
        )}
        <p
          className={`mt-2 text-sm font-semibold ${state === "open" ? "text-sea" : "text-ink/60"}`}
        >
          {STATE_LABEL[state]}
        </p>
      </div>
    </Link>
  );
}
