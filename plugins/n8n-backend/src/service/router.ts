import { Router } from 'express';
import type { Request, Response } from 'express';
import { Config } from '@backstage/config';
import type {
  HttpAuthService,
  LoggerService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  n8nWorkflowReadPermission,
  n8nWorkflowRunPermission,
} from '@internal/backstage-plugin-n8n-common';
import { N8nClient } from '../client/N8nClient';

/**
 * Options for creating the router.
 */
export interface RouterOptions {
  config: Config;
  logger: LoggerService;
  permissions: PermissionsService;
  httpAuth: HttpAuthService;
}

interface N8nEnvironmentConfig {
  baseUrl: string;
  apiKey: string;
}

/**
 * Creates the n8n backend router.
 */
export async function createRouter(
  options: RouterOptions,
): Promise<Router> {
  const { config, logger, permissions, httpAuth } = options;
  const router = Router();

  // Parse environment configurations
  const environments = new Map<string, N8nClient>();
  const n8nConfig = config.getOptionalConfig('n8n.environments');

  if (n8nConfig) {
    for (const envName of n8nConfig.keys()) {
      try {
        const envConfig = n8nConfig.getConfig(envName);
        const baseUrl = envConfig.getOptionalString('baseUrl');
        const apiKey = envConfig.getOptionalString('apiKey');

        if (!baseUrl || !apiKey) {
          logger.warn(
            `Skipping n8n environment '${envName}': missing baseUrl or apiKey configuration`,
          );
          continue;
        }

        const envSettings: N8nEnvironmentConfig = {
          baseUrl,
          apiKey,
        };

        environments.set(
          envName,
          new N8nClient({
            ...envSettings,
            logger: logger.child({ environment: envName }),
          }),
        );

        logger.info(`Registered n8n environment: ${envName}`);
      } catch (err) {
        logger.warn(
          `Failed to configure n8n environment '${envName}': ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  if (environments.size === 0) {
    logger.warn(
      'No n8n environments configured. Add configuration under n8n.environments in app-config.yaml with baseUrl and apiKey for each environment.',
    );
  }

  /**
   * Gets the n8n client for a given environment.
   */
  function getClient(env: string): N8nClient | undefined {
    return environments.get(env);
  }

  /**
   * Gets all available environment names.
   */
  function getEnvironments(): string[] {
    return Array.from(environments.keys());
  }

  /**
   * Helper to check permissions.
   */
  async function checkPermission(
    req: Request,
    permission: typeof n8nWorkflowReadPermission | typeof n8nWorkflowRunPermission,
  ): Promise<boolean> {
    const credentials = await httpAuth.credentials(req);
    const decision = await permissions.authorize(
      [{ permission }],
      { credentials },
    );
    return decision[0].result === AuthorizeResult.ALLOW;
  }

  // Health check endpoint
  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', environments: getEnvironments() });
  });

  // Get available environments
  router.get('/environments', async (req: Request, res: Response) => {
    try {
      const hasPermission = await checkPermission(req, n8nWorkflowReadPermission);
      if (!hasPermission) {
        res.status(403).json({ error: 'Permission denied' });
        return;
      }

      res.json({ environments: getEnvironments() });
    } catch (error) {
      logger.error('Failed to get environments', { error: error instanceof Error ? error.message : String(error) });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get workflows
  router.get('/workflows', async (req: Request, res: Response) => {
    try {
      const hasPermission = await checkPermission(req, n8nWorkflowReadPermission);
      if (!hasPermission) {
        res.status(403).json({ error: 'Permission denied' });
        return;
      }

      const env = req.query.env as string;
      const names = req.query.names as string | undefined;

      if (!env) {
        res.status(400).json({ error: 'Missing required query parameter: env' });
        return;
      }

      const client = getClient(env);
      if (!client) {
        res.status(404).json({ error: `Environment not found: ${env}` });
        return;
      }

      let workflows;
      if (names) {
        const workflowNames = names.split(',').map(n => n.trim());
        workflows = await client.getWorkflowsByNames(workflowNames);
      } else {
        workflows = await client.getWorkflows();
      }

      // Enrich with last execution data
      const enrichedWorkflows = await Promise.all(
        workflows.map(async workflow => {
          try {
            const executions = await client.getWorkflowExecutions(
              workflow.id,
              1,
            );
            return {
              ...workflow,
              lastExecution: executions[0] || null,
            };
          } catch {
            return {
              ...workflow,
              lastExecution: null,
            };
          }
        }),
      );

      res.json({ workflows: enrichedWorkflows });
    } catch (error) {
      logger.error('Failed to fetch workflows', { error: error instanceof Error ? error.message : String(error) });
      res.status(500).json({ error: 'Failed to fetch workflows' });
    }
  });

  // Get workflow executions
  router.get(
    '/workflows/:id/executions',
    async (req: Request, res: Response) => {
      try {
        const hasPermission = await checkPermission(req, n8nWorkflowReadPermission);
        if (!hasPermission) {
          res.status(403).json({ error: 'Permission denied' });
          return;
        }

        const { id } = req.params;
        const env = req.query.env as string;
        const limit = parseInt(req.query.limit as string, 10) || 10;

        if (!env) {
          res.status(400).json({ error: 'Missing required query parameter: env' });
          return;
        }

        const client = getClient(env);
        if (!client) {
          res.status(404).json({ error: `Environment not found: ${env}` });
          return;
        }

        const executions = await client.getWorkflowExecutions(id, limit);
        res.json({ executions });
      } catch (error) {
        logger.error('Failed to fetch executions', { error: error instanceof Error ? error.message : String(error) });
        res.status(500).json({ error: 'Failed to fetch executions' });
      }
    },
  );

  // Run workflow via webhook
  router.post('/workflows/:id/run', async (req: Request, res: Response) => {
    try {
      const hasPermission = await checkPermission(req, n8nWorkflowRunPermission);
      if (!hasPermission) {
        res.status(403).json({ error: 'Permission denied to run workflows' });
        return;
      }

      const { id } = req.params;
      const env = req.query.env as string;
      const webhookPath = req.query.webhookPath as string | undefined;
      const webhookMethod = req.query.webhookMethod as string | undefined;
      const { data } = req.body || {};

      if (!env) {
        res.status(400).json({ error: 'Missing required query parameter: env' });
        return;
      }

      const client = getClient(env);
      if (!client) {
        res.status(404).json({ error: `Environment not found: ${env}` });
        return;
      }

      const overrideInfo = [
        webhookPath ? `path: ${webhookPath}` : '',
        webhookMethod ? `method: ${webhookMethod}` : '',
      ].filter(Boolean).join(', ');

      logger.info(`Running workflow ${id} in environment ${env}${overrideInfo ? ` with ${overrideInfo}` : ''}`);
      const result = await client.runWorkflow(id, data, webhookPath, webhookMethod);
      res.json(result);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to run workflow', { error: errorMessage });

      if (errorMessage.includes('no webhook trigger found')) {
        res.status(400).json({ error: errorMessage });
        return;
      }

      res.status(500).json({ error: 'Failed to run workflow' });
    }
  });

  return router;
}

