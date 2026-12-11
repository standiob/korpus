import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CmsContent from "@/components/CmsContent";
import JsonLd from "@/components/JsonLd";
import PageTitle from "@/components/PageTitle";
import RegistrationForm from "@/components/RegistrationForm";
import { getEventBySlug, mediaUrl } from "@/lib/strapi";
import {
  formatEventDate,
  formatDate,
  minPriceGr,
  registrationState,
  STATE_LABEL,
} from "@/lib/events";
import { formatPln, priceToGr } from "@/lib/pricing";
import { SITE_URL, eventLd, seo } from "@/lib/seo";

export const revalidate = 30;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return {};
  const img = mediaUrl(event.cover);
  return seo({
    path: `/zapisy/${slug}`,
    title: event.title,
    description: event.excerpt ?? `Zapisy: ${event.title} — ${formatEventDate(event)}`,
    images: img ? [img] : undefined,
  });
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const state = registrationState(event);
  const img = mediaUrl(event.cover);
  const minPrice = minPriceGr(event);

  return (
    <>
      <JsonLd
        data={eventLd({
          name: event.title,
          description: event.excerpt ?? undefined,
          startDate: event.startDate,
          endDate: event.endDate ?? undefined,
          location: event.location ?? undefined,
          image: img,
          url: `${SITE_URL}/zapisy/${slug}`,
          priceFromPln: minPrice !== null ? minPrice / 100 : undefined,
          open: state === "open",
        })}
      />
      <PageTitle title={event.title} subtitle={formatEventDate(event)} />
      <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-12 lg:grid-cols-[1fr_320px]">
        <div>
          {img && (
            <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded bg-sand">
              <Image src={img} alt={event.cover?.alternativeText ?? event.title} fill priority
                sizes="(min-width: 1024px) 740px, 100vw" className="object-cover" />
            </div>
          )}
          {event.description && <CmsContent markdown={event.description} />}

          <section id="zapis" className="mt-12 scroll-mt-6">
            {state === "open" ? (
              <RegistrationForm
                eventSlug={event.slug}
                eventDate={event.startDate}
                options={event.options.map((o) => ({ name: o.name, price: o.price, description: o.description }))}
                maxParticipants={event.maxParticipantsPerOrder ?? 10}
                askBirthDate={!!event.askBirthDate}
                askTeamName={!!event.askTeamName}
                teamNameLabel={event.teamNameLabel || "Nazwa drużyny / klasy"}
                hasRegulations={!!event.regulations}
              />
            ) : (
              <div className="rounded bg-sand p-6 text-center">
                <p className="font-display text-lg font-bold">{STATE_LABEL[state]}</p>
                {state === "paused" && (
                  <p className="mt-2 text-sm">
                    Zapisy i płatności online uruchomimy wkrótce. Śledź nasz Facebook i bloga.
                  </p>
                )}
                {state === "notYet" && event.registrationOpen && (
                  <p className="mt-2 text-sm">Zapisy ruszają {formatDate(event.registrationOpen)}.</p>
                )}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded bg-white p-6 shadow-sm">
            <h2 className="font-display text-sm font-bold uppercase tracking-[1px] text-sea">Szczegóły</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-semibold">Termin</dt>
                <dd>{formatEventDate(event)}</dd>
              </div>
              {event.location && (
                <div>
                  <dt className="font-semibold">Miejsce</dt>
                  <dd>{event.location}</dd>
                </div>
              )}
              {event.options.length > 0 && (
                <div>
                  <dt className="font-semibold">Opłata</dt>
                  <dd>
                    <ul>
                      {event.options.map((o) => (
                        <li key={o.name}>
                          {o.name}: <strong>{formatPln(priceToGr(o.price))}</strong>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {event.registrationClose && (
                <div>
                  <dt className="font-semibold">Zapisy do</dt>
                  <dd>{formatDate(event.registrationClose)}</dd>
                </div>
              )}
              <div>
                <dt className="font-semibold">Status</dt>
                <dd className={state === "open" ? "font-semibold text-sea" : ""}>{STATE_LABEL[state]}</dd>
              </div>
            </dl>
            {state === "open" && (
              <a href="#zapis" className="btn-primary mt-6 block text-center">Zapisz się</a>
            )}
          </div>
          {!!event.attachments?.length && (
            <div className="rounded bg-white p-6 shadow-sm">
              <h2 className="font-display text-sm font-bold uppercase tracking-[1px] text-sea">Do pobrania</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {event.attachments.map((a) => (
                  <li key={a.url}>
                    <a href={mediaUrl(a) ?? "#"} target="_blank" rel="noopener" className="text-sea underline">
                      {a.name ?? a.alternativeText ?? "Plik"}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
