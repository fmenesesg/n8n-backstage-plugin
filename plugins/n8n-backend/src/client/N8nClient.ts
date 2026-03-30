import fetch from 'node-fetch';
import type { LoggerService } from '@backstage/backend-plugin-api';
import type {
  N8nWorkflow,
  N8nExecution,
  N8nRunWorkflowResponse,
  WebhookInfo,
} from '@internal/backstage-plugin-n8n-common';
import { isBodyMethod } from '@internal/backstage-plugin-n8n-common';

/**
 * Options for creating an N8nClient.
 */
export interface N8nClientOptions {
  /** Base URL of the n8n instance */
  baseUrl: string;
  /** API key for authentication */
  apiKey: string;
  /** Logger service */
  logger: LoggerService;
}

/**
 * Response format from n8n API - can be paginated or direct array
 */
interface N8nApiResponse<T> {
  data?: T[];
  nextCursor?: string;
}

/**
 * Client for interacting with the n8n API.
 * Supports both cloud and self-hosted versions.
 */
export class N8nClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly logger: LoggerService;

  constructor(options: N8nClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.apiKey = options.apiKey;
    this.logger = options.logger.child({ class: 'N8nClient' });
  }

  /**
   * Makes an authenticated request to the n8n API.
   */
  private async request<T>(
    path: string,
    options: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    const url = `${this.baseUrl}/api/v1${path}`;
    const { method = 'GET', body } = options;

    this.logger.debug(`Making ${method} request to ${url}`);

    const response = await fetch(url, {
      method,
      headers: {
        'X-N8N-API-KEY': this.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`n8n API error: ${response.status} - ${errorText}`);
      throw new Error(
        `n8n API request failed: ${response.status} ${response.statusText}`,
      );
    }

    return response.json() as Promise<T>;
  }

  /**
   * Extracts webhook info (path and HTTP method) from a workflow's nodes.
   * Looks for n8n-nodes-base.webhook node and extracts path/webhookId and httpMethod.
   */
  private findWebhookInfo(workflow: N8nWorkflow): WebhookInfo | undefined {
    const nodes = workflow.nodes as Array<{
      type: string;
      parameters?: { path?: string; httpMethod?: string };
      webhookId?: string;
    }> | undefined;

    if (!nodes) {
      return undefined;
    }

    const webhookNode = nodes.find(
      node => node.type === 'n8n-nodes-base.webhook',
    );

    if (!webhookNode) {
      return undefined;
    }

    const path = webhookNode.parameters?.path || webhookNode.webhookId;
    if (!path) {
      return undefined;
    }

    return {
      path,
      method: webhookNode.parameters?.httpMethod || 'POST',
    };
  }

  /**
   * Normalizes n8n API response to always return an array.
   * Handles both formats:
   * - Cloud/new: { data: [...] }
   * - Self-hosted/old: [...] or { data: [...] }
   */
  private normalizeArrayResponse<T>(response: T[] | N8nApiResponse<T>): T[] {
    if (Array.isArray(response)) {
      return response;
    }
    if (response && typeof response === 'object' && 'data' in response && Array.isArray(response.data)) {
      return response.data;
    }
    this.logger.warn('Unexpected API response format, returning empty array');
    return [];
  }

  /**
   * Fetches all workflows from n8n.
   * Supports both paginated and direct array responses.
   */
  async getWorkflows(): Promise<N8nWorkflow[]> {
    const response = await this.request<N8nWorkflow[] | N8nApiResponse<N8nWorkflow>>(
      '/workflows',
    );
    
    const workflows = this.normalizeArrayResponse(response);
    this.logger.info(`Fetched ${workflows.length} workflows from n8n`);
    return workflows;
  }

  /**
   * Fetches workflows by their names or IDs.
   * Supports matching by workflow name (case-insensitive) or exact ID.
   */
  async getWorkflowsByNames(namesOrIds: string[]): Promise<N8nWorkflow[]> {
    const allWorkflows = await this.getWorkflows();
    const normalizedInputs = namesOrIds.map(n => n.toLowerCase().trim());
    const exactIds = namesOrIds.map(n => n.trim());

    return allWorkflows.filter(workflow => {
      // Check if it matches by ID (exact match)
      if (exactIds.includes(workflow.id)) {
        return true;
      }
      // Check if it matches by name (case-insensitive)
      return normalizedInputs.includes(workflow.name.toLowerCase().trim());
    });
  }

  /**
   * Fetches a single workflow by ID.
   */
  async getWorkflow(id: string): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>(`/workflows/${id}`);
  }

  /**
   * Fetches executions for a workflow.
   * Supports both paginated and direct array responses.
   */
  async getWorkflowExecutions(
    workflowId: string,
    limit: number = 10,
  ): Promise<N8nExecution[]> {
    try {
      const response = await this.request<N8nExecution[] | N8nApiResponse<N8nExecution>>(
        `/executions?workflowId=${workflowId}&limit=${limit}`,
      );
      
      const executions = this.normalizeArrayResponse(response);
      this.logger.debug(`Fetched ${executions.length} executions for workflow ${workflowId}`);
      return executions;
    } catch (error) {
      // Some n8n versions may not support filtering by workflowId in the same way
      this.logger.warn(`Failed to fetch executions for workflow ${workflowId}, trying alternative approach`, {
        error: error instanceof Error ? error.message : String(error),
      });
      
      // Try fetching all executions and filtering manually
      try {
        const allResponse = await this.request<N8nExecution[] | N8nApiResponse<N8nExecution>>(
          `/executions?limit=${limit * 5}`,
        );
        const allExecutions = this.normalizeArrayResponse(allResponse);
        return allExecutions
          .filter(exec => exec.workflowId === workflowId)
          .slice(0, limit);
      } catch {
        this.logger.error(`Could not fetch executions for workflow ${workflowId}`);
        return [];
      }
    }
  }

  /**
   * Makes a webhook request (without /api/v1 prefix).
   */
  private async webhookRequest<T>(
    path: string,
    options: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const { method = 'POST', body } = options;

    this.logger.debug(`Making webhook ${method} request to ${url}`);

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Webhook error: ${response.status} - ${errorText}`);
      throw new Error(
        `Webhook request failed: ${response.status} ${response.statusText}`,
      );
    }

    return response.json() as Promise<T>;
  }

  /**
   * Runs a workflow by triggering its webhook.
   * Auto-detects webhook path and HTTP method from workflow nodes, or uses provided overrides.
   */
  async runWorkflow(
    workflowId: string,
    data?: Record<string, unknown>,
    webhookPathOverride?: string,
    webhookMethodOverride?: string,
  ): Promise<N8nRunWorkflowResponse> {
    try {
      const workflow = await this.getWorkflow(workflowId);
      const webhookInfo = this.findWebhookInfo(workflow);

      const webhookPath = webhookPathOverride || webhookInfo?.path;
      if (!webhookPath) {
        throw new Error('Workflow cannot be executed: no webhook trigger found');
      }

      const httpMethod = webhookMethodOverride || webhookInfo?.method || 'POST';
      const prefix = workflow.active ? '/webhook' : '/webhook-test';
      const normalizedPath = webhookPath.startsWith('/') ? webhookPath : `/${webhookPath}`;

      this.logger.info(
        `Running workflow ${workflowId} via ${workflow.active ? 'production' : 'test'} webhook: ${httpMethod} ${normalizedPath}`,
      );

      const shouldSendBody = isBodyMethod(httpMethod);
      if (data && !shouldSendBody) {
        this.logger.warn(
          `Data provided for ${httpMethod} request will be ignored (no body for ${httpMethod})`,
        );
      }

      await this.webhookRequest(`${prefix}${normalizedPath}`, {
        method: httpMethod,
        body: shouldSendBody ? (data || {}) : undefined,
      });

      return {
        executionId: 'webhook-triggered',
        success: true,
      };
    } catch (error) {
      this.logger.error(`Failed to run workflow ${workflowId}`, {
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Health check for the n8n connection.
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.getWorkflows();
      return true;
    } catch {
      return false;
    }
  }
}

