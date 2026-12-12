import Link from "next/link";
import { ORG } from "@/lib/site";
import SocialIcons from "@/components/SocialIcons";

/** Stopka jak na korpus.com.pl: dane stowarzyszenia i „Kim jesteśmy?”. */
export default function Footer() {
  return (
    <footer className="mt-auto bg-brown font-footer text-snow">
      <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-14 md:grid-cols-2">
        <div>
          <h5 className="font-display text-lg font-semibold tracking-[1px] text-amber">{ORG.name}</h5>
          <p className="mt-4 leading-7">
            {ORG.street} {ORG.postal}
            <br />
            NIP {ORG.nip}
            <br />
            KRS {ORG.krs}
            <br />
            REGON {ORG.regon}
            <br />
            {ORG.bank}
          </p>
        </div>
        <div>
          <h5 className="font-display text-lg font-semibold tracking-[1px] text-amber">Kim Jesteśmy?</h5>
          <p className="mt-4 leading-7">{ORG.about}</p>
          <div className="mt-5">
            <SocialIcons />
          </div>
          <p className="mt-4">
            <Link href="/polityka-prywatnosci" className="underline hover:text-amber">
              Polityka prywatności
            </Link>
          </p>
        </div>
      </div>
      <div className="border-t border-white/15 py-5 text-center font-sans text-xs text-white/80">
        © {new Date().getFullYear()} {ORG.name}
      </div>
    </footer>
  );
}
