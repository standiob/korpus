import { ORG } from "@/lib/site";

/** Ikony Facebook i YouTube (nagłówek i stopka). */
export default function SocialIcons() {
  return (
    <div className="flex items-center gap-2">
      <a
        href={ORG.facebook}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/70 text-white transition-colors hover:bg-white hover:text-brown"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.4H7.6V14h2.7v8h3.2z" />
        </svg>
      </a>
      <a
        href={ORG.youtube}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="YouTube"
        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/70 text-white transition-colors hover:bg-white hover:text-brown"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" />
        </svg>
      </a>
    </div>
  );
}
