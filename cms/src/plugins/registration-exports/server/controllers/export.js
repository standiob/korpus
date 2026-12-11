'use strict';

function sendCsv(ctx, result) {
  if (result.error) {
    return ctx.notFound('Nie znaleziono wydarzenia (podaj ?event=documentId)');
  }
  ctx.set('Content-Type', 'text/csv; charset=utf-8');
  ctx.set('Content-Disposition', `attachment; filename="${result.filename}"`);
  ctx.body = result.csv;
}

const svc = (strapi) => strapi.plugin('registration-exports').service('export');

module.exports = ({ strapi }) => ({
  async events(ctx) {
    ctx.body = { data: await svc(strapi).listEvents() };
  },

  async participants(ctx) {
    sendCsv(ctx, await svc(strapi).buildParticipantsCsv(ctx.query.event));
  },

  async payments(ctx) {
    sendCsv(ctx, await svc(strapi).buildPaymentsCsv(ctx.query.event));
  },
});
