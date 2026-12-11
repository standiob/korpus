'use strict';

/**
 * Strapi ładuje entrypoint serwera wtyczki tylko dla .js/.json
 * (loadConfigFile ignoruje .ts i zwraca {}).
 */
module.exports = require('./server');
