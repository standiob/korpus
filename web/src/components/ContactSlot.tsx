"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ContactForm from "@/components/ContactForm";

/**
 * Formularz kontaktowy w miejscu dawnego Contact Form 7 (`div.wp-contact` w treści strony
 * głównej, np. prawa kolumna pod „Masz pytanie? Pytaj!”). Bez znacznika — formularz pod treścią.
 */
export default function ContactSlot() {
  const [target, setTarget] = useState<HTMLElement | null | undefined>(undefined);
  useEffect(() => {
    // Treść CMS jest już w DOM; szukamy znacznika po pierwszym malowaniu.
    const frame = requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(".wp-contact");
      if (el) el.id = "kontakt";
      setTarget(el);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  if (target === undefined) return null;
  if (target) return createPortal(<ContactForm />, target);
  return (
    <div id="kontakt" className="scroll-mt-28 pt-4">
      <ContactForm />
    </div>
  );
}
