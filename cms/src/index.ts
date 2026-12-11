import type { Core } from '@strapi/strapi';

/**
 * Akcje publiczne (rola "public") nadawane automatycznie przy starcie.
 * Zgłoszenia (registration) celowo NIE są publiczne — dostęp wyłącznie
 * przez token API używany po stronie serwera przez frontend (Next.js).
 */
const PUBLIC_ACTIONS = [
  'api::event.event.find',
  'api::event.event.findOne',
  'api::post.post.find',
  'api::post.post.findOne',
  'api::category.category.find',
  'api::category.category.findOne',
  'api::page.page.find',
  'api::page.page.findOne',
];

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    const publicRole = await strapi.db
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: 'public' } });

    if (!publicRole) return;

    for (const action of PUBLIC_ACTIONS) {
      const existing = await strapi.db
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action, role: publicRole.id } });

      if (!existing) {
        await strapi.db.query('plugin::users-permissions.permission').create({
          data: { action, role: publicRole.id },
        });
        strapi.log.info(`Nadano publiczne uprawnienie: ${action}`);
      }
    }
  },
};
