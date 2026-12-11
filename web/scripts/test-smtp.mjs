#!/usr/bin/env node
/**
 * Test połączenia i wysyłki SMTP (OVH / dowolny host).
 *
 * Użycie (z katalogu web/):
 *   node --env-file=.env.local scripts/test-smtp.mjs
 *   node --env-file=.env.local scripts/test-smtp.mjs someone@example.com
 *
 * Bez argumentu wysyła na INVOICE_EMAIL lub SMTP_USER.
 */
import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST;
const port = parseInt(process.env.SMTP_PORT ?? "587", 10);
const secure = process.env.SMTP_SECURE === "true";
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.MAIL_FROM ?? "Złotowski Korpus Ekspedycyjny <no-reply@korpus.com.pl>";
const to =
  process.argv[2] ||
  process.env.INVOICE_EMAIL ||
  user;

if (!host) {
  console.error("Brak SMTP_HOST");
  process.exit(1);
}
if (!user || !pass) {
  console.error("Brak SMTP_USER lub SMTP_PASS");
  process.exit(1);
}
if (!to) {
  console.error("Podaj adres docelowy: node scripts/test-smtp.mjs email@...");
  process.exit(1);
}

console.log("Konfiguracja (bez hasła):");
console.log(`  host=${host} port=${port} secure=${secure}`);
console.log(`  user=${user} passLength=${pass.length}`);
console.log(`  from=${from}`);
console.log(`  to=${to}`);

const transport = nodemailer.createTransport({
  host,
  port,
  secure,
  auth: { user, pass },
});

try {
  await transport.verify();
  console.log("verify: OK");
} catch (err) {
  console.error("verify: FAIL");
  console.error(
    [err.message, err.code, err.responseCode, err.command, err.response]
      .filter(Boolean)
      .join(" | ")
  );
  if (err.responseCode === 535) {
    console.error(
      "\n535 Authentication failed — zresetuj hasło skrzynki w panelu OVH " +
        "(E-maile → skrzynka → Hasło) i zaktualizuj SMTP_PASS w .env / .env.local. " +
        "Dla OVH: 465 + SMTP_SECURE=true albo 587 + SMTP_SECURE=false."
    );
  }
  process.exit(1);
}

try {
  const info = await transport.sendMail({
    from,
    to,
    subject: "Korpus — test SMTP",
    text: `Test wysyłki SMTP z serwisu Korpusu\nCzas: ${new Date().toISOString()}\nHost: ${host}:${port}`,
  });
  console.log(`sendMail: OK (messageId=${info.messageId})`);
} catch (err) {
  console.error("sendMail: FAIL");
  console.error(
    [err.message, err.code, err.responseCode, err.command, err.response]
      .filter(Boolean)
      .join(" | ")
  );
  process.exit(1);
}
