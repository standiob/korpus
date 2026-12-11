import { notFound } from "next/navigation";
import BlogList from "../../BlogList";
import { seo } from "@/lib/seo";

export const revalidate = 60;
type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props) {
  const { n } = await params;
  return seo({ path: `/blog/page/${n}`, title: `Blog — strona ${n}` });
}

export default async function BlogPaged({ params }: Props) {
  const n = Number((await params).n);
  if (!Number.isInteger(n) || n < 1) notFound();
  return <BlogList page={n} title="Blog" base="/blog" />;
}
