import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CmsContent from "@/components/CmsContent";
import JsonLd from "@/components/JsonLd";
import { getPost, mediaUrl, type Post } from "@/lib/strapi";
import { formatDate } from "@/lib/events";
import { dayRangeUtc, postPath } from "@/lib/paths";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, seo } from "@/lib/seo";

export const revalidate = 300;
type Props = { params: Promise<{ y: string; m: string; d: string; slug: string }> };

async function load(p: Awaited<Props["params"]>): Promise<Post | null> {
  if (!/^\d{4}$/.test(p.y) || !/^\d{2}$/.test(p.m) || !/^\d{2}$/.test(p.d)) return null;
  const [from, to] = dayRangeUtc(p.y, p.m, p.d);
  const post = await getPost(decodeURIComponent(p.slug), from, to);
  if (!post) return null;
  // Dokładna zgodność dnia w strefie Europe/Warsaw
  const expected = `/blog/${p.y}/${p.m}/${p.d}/${decodeURIComponent(p.slug)}`;
  return postPath(post) === expected ? post : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load(await params);
  if (!post) return {};
  const img = mediaUrl(post.cover);
  return seo({
    path: postPath(post),
    title: post.title,
    description: post.excerpt ?? undefined,
    ogType: "article",
    images: img ? [img] : undefined,
  });
}

export default async function PostPage({ params }: Props) {
  const post = await load(await params);
  if (!post) notFound();
  const img = mediaUrl(post.cover);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          datePublished: post.date,
          image: img ?? DEFAULT_OG_IMAGE,
          url: `${SITE_URL}${postPath(post)}`,
          publisher: { "@type": "Organization", name: SITE_NAME },
        }}
      />
      {/* Jak w Bridge: zdjęcie wpisu, pod nim data, kategorie i tytuł */}
      <article className="mx-auto max-w-[1100px] px-4 py-12">
        {img && post.showCover !== false && (
          <Image
            src={img}
            alt={post.cover?.alternativeText ?? post.title}
            width={post.cover?.width ?? 1200}
            height={post.cover?.height ?? 800}
            priority
            sizes="(min-width: 1100px) 1100px, 100vw"
            className="mb-6 h-auto w-full"
          />
        )}
        <p className="font-display text-sm uppercase tracking-[1px] text-ink/60">
          {formatDate(post.date)}
          {post.categories?.map((c) => (
            <span key={c.slug}>
              {" · "}
              <Link href={`/blog/category/${c.slug}`} className="hover:text-brown">
                {c.name}
              </Link>
            </span>
          ))}
        </p>
        <h1 className="mb-8 mt-2 font-display text-2xl font-bold uppercase leading-tight tracking-[1px] text-amber md:text-[30px]">
          {post.title}
        </h1>
        {post.event && (
          <p className="mb-8 rounded bg-sand p-4 text-center">
            <Link href={`/zapisy/${post.event.slug}`} className="btn-primary">
              Zapisz się: {post.event.title}
            </Link>
          </p>
        )}
        {post.content && <CmsContent markdown={post.content} />}
        {!!post.categories?.length && (
          <p className="mt-10 border-t border-ink/10 pt-4 text-sm">
            Kategorie:{" "}
            {post.categories.map((c, i) => (
              <span key={c.slug}>
                {i > 0 && ", "}
                <Link href={`/blog/category/${c.slug}`} className="text-sea underline">
                  {c.name}
                </Link>
              </span>
            ))}
          </p>
        )}
      </article>
    </>
  );
}
