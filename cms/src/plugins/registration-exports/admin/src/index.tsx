import type { StrapiApp } from '@strapi/strapi/admin';
import pluginId from './pluginId';
import PluginIcon from './components/PluginIcon';

export default {
  register(app: StrapiApp) {
    app.registerPlugin({
      id: pluginId,
      name: 'Eksporty zgłoszeń',
    });

    app.addMenuLink({
      to: `/plugins/${pluginId}`,
      icon: PluginIcon,
      intlLabel: {
        id: `${pluginId}.plugin.name`,
        defaultMessage: 'Eksporty',
      },
      // Strapi 5: dynamic import musi wskazywać na default export strony
      Component: () => import('./pages/HomePage'),
      permissions: [],
      position: 5,
    });
  },
};
