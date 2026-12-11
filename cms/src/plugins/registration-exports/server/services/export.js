'use strict';

const { toCsv, pln } = require('../utils/csv');

function slugify(name) {
  return (
    (name || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\w.-]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 40) || 'wydarzenie'
  );
}

async function loadEvent(strapi, documentId) {
  if (!documentId) return null;
  return strapi.documents('api::event.event').findOne({ documentId });
}

async function loadRegistrations(strapi, eventDocumentId, statuses) {
  return strapi.documents('api::registration.registration').findMany({
    filters: {
      paymentStatus: { $in: statuses },
      event: { documentId: eventDocumentId },
    },
    populate: ['participants'],
    sort: 'lastName:asc',
    limit: 10000,
  });
}

module.exports = ({ strapi }) => ({
  /** Wydarzenia do wyboru w panelu eksportów (najnowsze pierwsze). */
  async listEvents() {
    const events = await strapi.documents('api::event.event').findMany({
      sort: 'startDate:desc',
      fields: ['title', 'startDate'],
      limit: 200,
    });
    const out = [];
    for (const e of events) {
      const paid = await strapi.documents('api::registration.registration').count({
        filters: { paymentStatus: 'paid', event: { documentId: e.documentId } },
      });
      out.push({ documentId: e.documentId, title: e.title, startDate: e.startDate, paid });
    }
    return out;
  },

  /** Lista uczestników (jeden wiersz = jedna osoba) — opłacone zgłoszenia. */
  async buildParticipantsCsv(eventDocumentId) {
    const event = await loadEvent(strapi, eventDocumentId);
    if (!event) return { error: 'event_not_found' };
    const regs = await loadRegistrations(strapi, event.documentId, ['paid']);

    const rows = [];
    for (const r of regs) {
      const people = r.participants?.length ? r.participants : [];
      for (const p of people) {
        rows.push([
          p.lastName ?? '',
          p.firstName ?? '',
          p.birthDate ?? '',
          p.option ?? '',
          pln(p.priceGr),
          r.teamName ?? '',
          `${r.firstName ?? ''} ${r.lastName ?? ''}`.trim(),
          r.email ?? '',
          r.phone ?? '',
          r.city ?? '',
          r.imageConsentAccepted ? 'tak' : 'nie',
          r.notes ?? '',
          r.documentId ?? '',
        ]);
      }
    }
    rows.sort((a, b) => `${a[0]} ${a[1]}`.localeCompare(`${b[0]} ${b[1]}`, 'pl'));

    const csv = toCsv(
      [
        'nazwisko',
        'imie',
        'data_urodzenia',
        'opcja',
        'cena_zl',
        'druzyna_klasa',
        'osoba_kontaktowa',
        'email',
        'telefon',
        'miejscowosc',
        'zgoda_wizerunek',
        'uwagi',
        'id_zgloszenia',
      ],
      rows
    );
    return { csv, filename: `uczestnicy-${slugify(event.title)}.csv`, count: rows.length };
  },

  /** Zestawienie wpłat (jeden wiersz = jedno zgłoszenie/płatność). */
  async buildPaymentsCsv(eventDocumentId) {
    const event = await loadEvent(strapi, eventDocumentId);
    if (!event) return { error: 'event_not_found' };
    const regs = await loadRegistrations(strapi, event.documentId, ['paid']);

    const csv = toCsv(
      [
        'data_platnosci',
        'nazwisko',
        'imie',
        'email',
        'telefon',
        'druzyna_klasa',
        'liczba_osob',
        'kwota_zl',
        'bramka',
        'id_transakcji',
        'faktura',
        'faktura_nazwa',
        'faktura_nip',
        'faktura_adres',
        'faktura_email',
        'id_zgloszenia',
      ],
      regs.map((r) => [
        r.paidAt ?? '',
        r.lastName ?? '',
        r.firstName ?? '',
        r.email ?? '',
        r.phone ?? '',
        r.teamName ?? '',
        r.participantsCount ?? r.participants?.length ?? '',
        pln(r.amountGr),
        r.paymentProvider ?? '',
        r.paymentId ?? '',
        r.wantsInvoice ? 'tak' : 'nie',
        r.invoiceName ?? '',
        r.invoiceNip ?? '',
        r.invoiceAddress ?? '',
        r.invoiceEmail ?? '',
        r.documentId ?? '',
      ])
    );
    return { csv, filename: `wplaty-${slugify(event.title)}.csv`, count: regs.length };
  },
});
