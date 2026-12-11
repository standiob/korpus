"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MENU, ORG } from "@/lib/site";

function SocialIcons() {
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

/** Nagłówek jak w motywie Bridge na korpus.com.pl: brązowe tło, okrągłe logo, menu Montserrat. */
export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="relative z-50 bg-brown text-white">
      <div className="mx-auto flex h-[100px] max-w-[1100px] items-center justify-between gap-6 px-4">
        <Link href="/" className="shrink-0" aria-label={ORG.shortName}>
          <Image
            src="/brand/logo-zke-kolo.png"
            alt={ORG.shortName}
            width={100}
            height={95}
            priority
            className="h-[70px] w-auto"
          />
        </Link>

        <nav className="hidden h-full items-center lg:flex" aria-label="Menu główne">
          <ul className="flex h-full items-center">
            {MENU.map((item) => (
              <li key={item.label} className="group relative flex h-full items-center">
                <Link
                  href={item.href}
                  className={`px-4 font-display text-[15px] font-bold tracking-[1px] capitalize transition-colors hover:text-amber ${
                    !item.children && isActive(item.href) ? "text-amber" : "text-white"
                  }`}
                >
                  {item.label}
                </Link>
                {item.children && (
                  <ul className="invisible absolute top-full left-0 min-w-[240px] bg-brown-dark py-2 opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          className="block px-5 py-2 font-display text-sm text-white/90 hover:bg-brown hover:text-amber"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="ml-4">
            <SocialIcons />
          </div>
        </nav>

        <button
          type="button"
          className="lg:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Menu"
        >
          <span className="block h-0.5 w-7 bg-white" />
          <span className="mt-1.5 block h-0.5 w-7 bg-white" />
          <span className="mt-1.5 block h-0.5 w-7 bg-white" />
        </button>
      </div>

      {open && (
        <nav className="border-t border-white/15 bg-brown px-4 pb-4 lg:hidden" aria-label="Menu mobilne">
          <ul>
            {MENU.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block py-2.5 font-display font-bold tracking-[1px] text-white"
                >
                  {item.label}
                </Link>
                {item.children && (
                  <ul className="border-l border-white/20 pl-4">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={() => setOpen(false)}
                          className="block py-1.5 font-display text-sm text-white/85"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <SocialIcons />
          </div>
        </nav>
      )}
    </header>
  );
}
