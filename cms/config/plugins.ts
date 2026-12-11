import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  'registration-exports': {
    enabled: true,
    resolve: './src/plugins/registration-exports',
  },
});

export default config;
