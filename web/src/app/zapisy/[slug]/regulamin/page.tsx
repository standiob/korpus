import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CmsContent from "@/components/CmsContent";
import PageTitle from "@/components/PageTitle";
import { getEventBySlug } from "@/lib/strapi";
import { seo } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  return event ? seo({ path: `/zapisy/${slug}/regulamin`, title: `Regulamin — ${event.title}` }) : {};
}

export default async function RegulationsPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event?.regulations) notFound();
  return (
    <>
      <PageTitle title={`Regulamin — ${event.title}`} />
      <div className="mx-auto max-w-[860px] px-4 py-12">
        <CmsContent markdown={event.regulations} />
      </div>
    </>
  );
}
