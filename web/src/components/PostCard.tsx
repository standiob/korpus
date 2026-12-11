import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/lib/strapi";
import { mediaUrl } from "@/lib/strapi";
import { formatDate } from "@/lib/events";
import { postPath } from "@/lib/paths";

export default function PostCard({ post }: { post: Post }) {
  const img = mediaUrl(post.cover);
  const href = postPath(post);
  return (
    <article className="flex flex-col overflow-hidden rounded bg-white shadow-sm">
      {img && (
        <Link href={href} className="relative block aspect-[16/10] bg-sand">
          <Image
            src={img}
            alt={post.cover?.alternativeText ?? post.title}
            fill
            sizes="(min-width: 1024px) 350px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        </Link>
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[1px] text-ink/60">
          {formatDate(post.date)}
          {post.categories?.[0] && (
            <>
              {" · "}
              <Link href={`/blog/category/${post.categories[0].slug}`} className="hover:text-sea">
                {post.categories[0].name}
              </Link>
            </>
          )}
        </p>
        <h3 className="mt-2 font-display text-lg font-bold leading-snug">
          <Link href={href} className="hover:text-sea">
            {post.title}
          </Link>
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-4 text-sm text-ink/80">{post.excerpt}</p>}
        <Link href={href} className="mt-auto pt-4 text-sm font-semibold text-sea hover:text-brown">
          Czytaj dalej →
        </Link>
      </div>
    </article>
  );
}
