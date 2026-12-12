import { NextResponse } from "next/server";
import { z } from "zod";
import { sendContactMessage } from "@/lib/mailer";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  message: z.string().trim().min(5).max(5000),
  privacyAccepted: z.literal(true),
  // Pole-pułapka na boty: człowiek go nie widzi i zostawia puste.
  website: z.string().max(0).optional(),
});

/** Formularz „Masz pytanie? Pytaj!” — wiadomość trafia mailem do Korpusu, nic nie zapisujemy. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { name, email, message } = parsed.data;
  try {
    await sendContactMessage({ name, email, message });
  } catch {
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
