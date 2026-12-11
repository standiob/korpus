import PageTitle from "@/components/PageTitle";
import Pagination from "@/components/Pagination";
import PostCard from "@/components/PostCard";
import { getPosts } from "@/lib/strapi";

export default async function BlogList({
  page,
  title,
  categorySlug,
  base,
}: {
  page: number;
  title: string;
  categorySlug?: string;
  base: string;
}) {
  const { posts, pageCount } = await getPosts({ page, pageSize: 12, categorySlug });
  return (
    <>
      <PageTitle title={title} />
      <div className="mx-auto max-w-[1100px] px-4 py-12">
        {posts.length === 0 ? (
          <p className="py-10 text-center text-ink/70">Brak wpisów.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.documentId} post={p} />
            ))}
          </div>
        )}
        <Pagination page={page} pageCount={pageCount} base={base} />
      </div>
    </>
  );
}
