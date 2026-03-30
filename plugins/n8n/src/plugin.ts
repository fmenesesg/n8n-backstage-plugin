import {
  createPlugin,
  createComponentExtension,
  createApiFactory,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/core-plugin-api';
import { Entity } from '@backstage/catalog-model';
import { N8N_ENABLED_ANNOTATION } from '@internal/backstage-plugin-n8n-common';
import { n8nApiRef, N8nApiClient } from './api';

/**
 * The n8n frontend plugin.
 *
 * @public
 */
export const n8nPlugin = createPlugin({
  id: 'n8n',
  apis: [
    createApiFactory({
      api: n8nApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory: ({ discoveryApi, fetchApi }) =>
        new N8nApiClient({ discoveryApi, fetchApi }),
    }),
  ],
});

/**
 * Entity content component for displaying n8n workflows.
 *
 * @public
 */
export const EntityN8nContent = n8nPlugin.provide(
  createComponentExtension({
    name: 'EntityN8nContent',
    component: {
      lazy: () =>
        import('./components/EntityN8nContent').then(m => m.EntityN8nContent),
    },
  }),
);

/**
 * Checks if n8n integration is available for an entity.
 *
 * @public
 */
export const isN8nAvailable = (entity: Entity): boolean => {
  return entity.metadata.annotations?.[N8N_ENABLED_ANNOTATION] === 'true';
};

