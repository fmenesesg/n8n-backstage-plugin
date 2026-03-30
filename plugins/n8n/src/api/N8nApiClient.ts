import { DiscoveryApi, FetchApi } from '@backstage/core-plugin-api';
import type {
  N8nWorkflowWithExecution,
  N8nExecution,
  N8nRunWorkflowResponse,
} from '@internal/backstage-plugin-n8n-common';
import { N8nApi } from './N8nApi';

/**
 * Options for creating the N8nApiClient.
 */
export interface N8nApiClientOptions {
  discoveryApi: DiscoveryApi;
  fetchApi: FetchApi;
}

/**
 * Client implementation for the n8n API.
 */
export class N8nApiClient implements N8nApi {
  private readonly discoveryApi: DiscoveryApi;
  private readonly fetchApi: FetchApi;

  constructor(options: N8nApiClientOptions) {
    this.discoveryApi = options.discoveryApi;
    this.fetchApi = options.fetchApi;
  }

  private async getBaseUrl(): Promise<string> {
    return await this.discoveryApi.getBaseUrl('n8n');
  }

  private async fetch<T>(
    path: string,
    options?: RequestInit,
  ): Promise<T> {
    const baseUrl = await this.getBaseUrl();
    const response = await this.fetchApi.fetch(`${baseUrl}${path}`, options);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Request failed: ${response.status} - ${error}`);
    }

    return response.json();
  }

  async getEnvironments(): Promise<string[]> {
    const response = await this.fetch<{ environments: string[] }>(
      '/environments',
    );
    return response.environments;
  }

  async getWorkflows(
    env: string,
    workflowNames?: string[],
  ): Promise<N8nWorkflowWithExecution[]> {
    const params = new URLSearchParams({ env });
    if (workflowNames && workflowNames.length > 0) {
      params.set('names', workflowNames.join(','));
    }

    const response = await this.fetch<{
      workflows: N8nWorkflowWithExecution[];
    }>(`/workflows?${params.toString()}`);
    return response.workflows;
  }

  async getWorkflowExecutions(
    env: string,
    workflowId: string,
    limit: number = 10,
  ): Promise<N8nExecution[]> {
    const params = new URLSearchParams({
      env,
      limit: limit.toString(),
    });

    const response = await this.fetch<{ executions: N8nExecution[] }>(
      `/workflows/${workflowId}/executions?${params.toString()}`,
    );
    return response.executions;
  }

  async runWorkflow(
    env: string,
    workflowId: string,
    data?: Record<string, unknown>,
    webhookPath?: string,
    webhookMethod?: string,
  ): Promise<N8nRunWorkflowResponse> {
    const params = new URLSearchParams({ env });
    if (webhookPath) {
      params.set('webhookPath', webhookPath);
    }
    if (webhookMethod) {
      params.set('webhookMethod', webhookMethod);
    }

    return this.fetch<N8nRunWorkflowResponse>(
      `/workflows/${workflowId}/run?${params.toString()}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: data ? JSON.stringify({ data }) : undefined,
      },
    );
  }
}

