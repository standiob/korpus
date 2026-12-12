"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MENU, ORG } from "@/lib/site";
import SocialIcons from "@/components/SocialIcons";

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
