/** Pasek tytułu strony (Bridge: tytuł na jasnym tle, Montserrat 38px). */
export default function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-ink/10 bg-sand">
      <div className="mx-auto max-w-[1100px] px-4 py-10">
        <h1 className="font-display text-3xl font-bold leading-tight md:text-[38px]">{title}</h1>
        {subtitle && <p className="mt-2 text-ink/70">{subtitle}</p>}
      </div>
    </div>
  );
}
