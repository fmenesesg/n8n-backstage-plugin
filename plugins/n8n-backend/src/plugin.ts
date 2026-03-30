import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './service/router';

/**
 * The n8n backend plugin.
 *
 * @public
 */
export const n8nPlugin = createBackendPlugin({
  pluginId: 'n8n',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        httpRouter: coreServices.httpRouter,
        permissions: coreServices.permissions,
        httpAuth: coreServices.httpAuth,
      },
      async init({ config, logger, httpRouter, permissions, httpAuth }) {
        logger.info('Initializing n8n backend plugin');

        const router = await createRouter({
          config,
          logger,
          permissions,
          httpAuth,
        });

        httpRouter.use(router);
        httpRouter.addAuthPolicy({
          path: '/health',
          allow: 'unauthenticated',
        });
      },
    });
  },
});

