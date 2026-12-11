import BlogList from "./BlogList";
import { seo } from "@/lib/seo";

export const revalidate = 60;
export const metadata = seo({ path: "/blog", title: "Blog", description: "Relacje, zapowiedzi i aktualności Złotowskiego Korpusu Ekspedycyjnego." });

export default function BlogPage() {
  return <BlogList page={1} title="Blog" base="/blog" />;
}
