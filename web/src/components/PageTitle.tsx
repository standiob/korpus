import Image from "next/image";
import type { ReactNode } from "react";

/**
 * Pasek tytułu strony (Bridge: tytuł na jasnym tle, Montserrat 38px).
 * Ze zdjęciem — jak nagłówek z tłem w Bridge: zdjęcie na całą szerokość, biały tytuł na nim.
 */
export default function PageTitle({
  title,
  subtitle,
  image,
}: {
  title: string;
  subtitle?: ReactNode;
  image?: string | null;
}) {
  if (image) {
    return (
      <div className="relative flex h-[260px] items-center overflow-hidden bg-brown-dark md:h-[380px]">
        <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-black/35" />
        <div className="relative mx-auto w-full max-w-[1100px] px-4 text-center text-white">
          <h1 className="font-display text-3xl font-bold uppercase leading-tight tracking-[2px] drop-shadow md:text-[47px]">{title}</h1>
          {subtitle && <div className="mt-2 text-white/85">{subtitle}</div>}
        </div>
      </div>
    );
  }
  return (
    <div className="border-b border-ink/10 bg-sand">
      <div className="mx-auto max-w-[1100px] px-4 py-10">
        <h1 className="font-display text-3xl font-bold leading-tight md:text-[38px]">{title}</h1>
        {subtitle && <div className="mt-2 text-ink/70">{subtitle}</div>}
      </div>
    </div>
  );
}
