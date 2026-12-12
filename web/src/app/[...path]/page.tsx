import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CmsContent from "@/components/CmsContent";
import PageTitle from "@/components/PageTitle";
import { getPage, mediaUrl } from "@/lib/strapi";
import { seo } from "@/lib/seo";

export const revalidate = 300;
type Props = { params: Promise<{ path: string[] }> };

const toPath = (segments: string[]) => segments.map(decodeURIComponent).join("/");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = toPath((await params).path);
  const page = await getPage(path);
  return page ? seo({ path: `/${path}`, title: page.title }) : {};
}

/** Strony przeniesione z WordPressa pod tymi samymi adresami (np. /o-nas, /imprezy/kociol). */
export default async function CmsPage({ params }: Props) {
  const path = toPath((await params).path);
  const page = await getPage(path);
  if (!page) notFound();
  const img = mediaUrl(page.cover);
  return (
    <>
      {page.showTitle === false ? (
        <h1 className="sr-only">{page.title}</h1>
      ) : (
        <PageTitle title={page.title} image={img} />
      )}
      <div className="mx-auto max-w-[1100px] px-4 py-12">
        {page.content && <CmsContent markdown={page.content} />}
        {!!page.attachments?.length && (
          <ul className="mt-8 space-y-2">
            {page.attachments.map((a) => (
              <li key={a.url}>
                <a href={mediaUrl(a) ?? "#"} target="_blank" rel="noopener" className="text-sea underline">
                  {a.name ?? a.alternativeText ?? "Plik"}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
