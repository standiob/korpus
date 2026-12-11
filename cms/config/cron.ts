import type { Core } from '@strapi/strapi';

/**
 * Zadania cron Strapi.
 *
 * expireStaleRegistrations — porzucone zgłoszenia (paymentStatus `pending`) starsze niż
 * PENDING_TTL_HOURS są automatycznie oznaczane jako `expired`, dzięki czemu
 * oddają zarezerwowane miejsce (licznik wolnych miejsc liczy `pending` + `paid`).
 */

const PENDING_TTL_HOURS = 24;

export default {
  expireStaleRegistrations: {
    task: async ({ strapi }: { strapi: Core.Strapi }) => {
      const cutoff = new Date(
        Date.now() - PENDING_TTL_HOURS * 60 * 60 * 1000
      ).toISOString();

      const { count } = await strapi.db
        .query('api::registration.registration')
        .updateMany({
          where: { paymentStatus: 'pending', createdAt: { $lt: cutoff } },
          data: { paymentStatus: 'expired' },
        });

      if (count > 0) {
        strapi.log.info(
          `[cron] Wygaszono ${count} porzuconych zgłoszeń (paymentStatus pending > ${PENDING_TTL_HOURS}h → expired)`
        );
      }
    },
    options: {
      // co godzinę (minuta 0)
      rule: '0 * * * *',
    },
  },
};
