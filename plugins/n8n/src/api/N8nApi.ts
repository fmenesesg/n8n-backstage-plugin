import { createApiRef } from '@backstage/core-plugin-api';
import type {
  N8nWorkflowWithExecution,
  N8nExecution,
  N8nRunWorkflowResponse,
} from '@internal/backstage-plugin-n8n-common';

/**
 * Interface for the n8n API.
 *
 * @public
 */
export interface N8nApi {
  /**
   * Gets available n8n environments.
   */
  getEnvironments(): Promise<string[]>;

  /**
   * Gets workflows by name for a given environment.
   */
  getWorkflows(
    env: string,
    workflowNames?: string[],
  ): Promise<N8nWorkflowWithExecution[]>;

  /**
   * Gets executions for a workflow.
   */
  getWorkflowExecutions(
    env: string,
    workflowId: string,
    limit?: number,
  ): Promise<N8nExecution[]>;

  /**
   * Runs a workflow via its webhook.
   * @param env - The n8n environment
   * @param workflowId - The workflow ID
   * @param data - Optional data to send to the webhook
   * @param webhookPath - Optional webhook path override (used as fallback if auto-detect fails)
   * @param webhookMethod - Optional HTTP method override (GET, POST, PUT, etc.)
   */
  runWorkflow(
    env: string,
    workflowId: string,
    data?: Record<string, unknown>,
    webhookPath?: string,
    webhookMethod?: string,
  ): Promise<N8nRunWorkflowResponse>;
}

/**
 * API reference for the n8n plugin.
 *
 * @public
 */
export const n8nApiRef = createApiRef<N8nApi>({
  id: 'plugin.n8n.api',
});

