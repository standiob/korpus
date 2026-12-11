'use strict';

module.exports = [
  { method: 'GET', path: '/events', handler: 'export.events', config: { policies: [] } },
  { method: 'GET', path: '/participants.csv', handler: 'export.participants', config: { policies: [] } },
  { method: 'GET', path: '/payments.csv', handler: 'export.payments', config: { policies: [] } },
];
