import { notFound } from "next/navigation";
import type { Metadata } from "next";
import BlogList from "../../BlogList";
import { getCategory } from "@/lib/strapi";
import { seo } from "@/lib/seo";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string[] }> };

/**
 * Adresy kategorii jak w WordPressie: /blog/category/imprezy/kajaki[/page/2].
 * Ostatni segment (przed ewentualnym /page/N) to slug kategorii.
 */
function parse(segments: string[]) {
  let page = 1;
  let segs = segments;
  if (segs.length >= 3 && segs[segs.length - 2] === "page") {
    page = Number(segs[segs.length - 1]);
    segs = segs.slice(0, -2);
  }
  return { slug: segs[segs.length - 1], page, base: `/blog/category/${segs.join("/")}` };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, base } = parse((await params).slug);
  const cat = await getCategory(slug);
  return cat ? seo({ path: base, title: cat.name, description: cat.description ?? undefined }) : {};
}

export default async function CategoryPage({ params }: Props) {
  const { slug, page, base } = parse((await params).slug);
  if (!Number.isInteger(page) || page < 1) notFound();
  const cat = await getCategory(slug);
  if (!cat) notFound();
  return <BlogList page={page} title={cat.name} categorySlug={cat.slug} base={base} />;
}
