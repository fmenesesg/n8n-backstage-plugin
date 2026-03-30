import { N8nClient } from './N8nClient';
import type { LoggerService } from '@backstage/backend-plugin-api';
import type { N8nWorkflow } from '@internal/backstage-plugin-n8n-common';
import { isBodyMethod } from '@internal/backstage-plugin-n8n-common';

jest.mock('node-fetch');

const mockLogger: LoggerService = {
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  child: jest.fn().mockReturnThis(),
};

const createClient = (baseUrl = 'https://n8n.example.com') => {
  return new N8nClient({
    baseUrl,
    apiKey: 'test-api-key',
    logger: mockLogger,
  });
};

describe('N8nClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWebhookInfo', () => {
    it('should extract path and method from webhook node', () => {
      const client = createClient();
      const workflow: N8nWorkflow = {
        id: '1',
        name: 'Test Workflow',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: {
              path: 'my-webhook-path',
              httpMethod: 'GET',
            },
          },
        ],
      };

      const info = (client as any).findWebhookInfo(workflow);
      expect(info).toEqual({ path: 'my-webhook-path', method: 'GET' });
    });

    it('should default method to POST when not specified', () => {
      const client = createClient();
      const workflow: N8nWorkflow = {
        id: '2',
        name: 'Test Workflow',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'test-path' },
          },
        ],
      };

      const info = (client as any).findWebhookInfo(workflow);
      expect(info).toEqual({ path: 'test-path', method: 'POST' });
    });

    it('should extract webhookId when path is not specified', () => {
      const client = createClient();
      const workflow: N8nWorkflow = {
        id: '3',
        name: 'Test Workflow',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            webhookId: 'abc-123-webhook-id',
            parameters: { httpMethod: 'PUT' },
          },
        ],
      };

      const info = (client as any).findWebhookInfo(workflow);
      expect(info).toEqual({ path: 'abc-123-webhook-id', method: 'PUT' });
    });

    it('should return undefined when no webhook node exists', () => {
      const client = createClient();
      const workflow: N8nWorkflow = {
        id: '4',
        name: 'Test Workflow',
        active: true,
        nodes: [
          { type: 'n8n-nodes-base.httpRequest', parameters: {} },
        ],
      };

      const info = (client as any).findWebhookInfo(workflow);
      expect(info).toBeUndefined();
    });

    it('should return undefined when workflow has no nodes', () => {
      const client = createClient();
      const workflow: N8nWorkflow = {
        id: '5',
        name: 'Test Workflow',
        active: true,
      };

      const info = (client as any).findWebhookInfo(workflow);
      expect(info).toBeUndefined();
    });
  });

  describe('isBodyMethod helper', () => {
    it('should return true for POST, PUT, PATCH, DELETE', () => {
      expect(isBodyMethod('POST')).toBe(true);
      expect(isBodyMethod('PUT')).toBe(true);
      expect(isBodyMethod('PATCH')).toBe(true);
      expect(isBodyMethod('DELETE')).toBe(true);
    });

    it('should return false for GET, HEAD, OPTIONS', () => {
      expect(isBodyMethod('GET')).toBe(false);
      expect(isBodyMethod('HEAD')).toBe(false);
      expect(isBodyMethod('OPTIONS')).toBe(false);
    });

    it('should handle lowercase methods', () => {
      expect(isBodyMethod('post')).toBe(true);
      expect(isBodyMethod('get')).toBe(false);
    });
  });

  describe('runWorkflow', () => {
    const fetch = require('node-fetch') as jest.MockedFunction<typeof import('node-fetch').default>;

    beforeEach(() => {
      fetch.mockReset();
    });

    it('should call /webhook/ for active workflow with webhook node', async () => {
      const client = createClient();
      
      const workflowWithWebhook: N8nWorkflow = {
        id: '1',
        name: 'Active Workflow',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'order-webhook' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflowWithWebhook,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        } as any);

      const result = await client.runWorkflow('1', { orderId: 123 });

      expect(result.success).toBe(true);
      expect(result.executionId).toBe('webhook-triggered');

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[0]).toBe('https://n8n.example.com/webhook/order-webhook');
      expect(webhookCall[1]?.method).toBe('POST');
    });

    it('should call /webhook-test/ for inactive workflow', async () => {
      const client = createClient();

      const inactiveWorkflow: N8nWorkflow = {
        id: '2',
        name: 'Inactive Workflow',
        active: false,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'test-path' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => inactiveWorkflow,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('2');

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[0]).toBe('https://n8n.example.com/webhook-test/test-path');
    });

    it('should use webhookPathOverride when provided', async () => {
      const client = createClient();

      const workflowNoWebhook: N8nWorkflow = {
        id: '3',
        name: 'No Webhook Workflow',
        active: true,
        nodes: [],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflowNoWebhook,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('3', undefined, 'manual-path');

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[0]).toBe('https://n8n.example.com/webhook/manual-path');
    });

    it('should throw error when no webhook path available', async () => {
      const client = createClient();

      const workflowNoWebhook: N8nWorkflow = {
        id: '4',
        name: 'No Webhook Workflow',
        active: true,
        nodes: [
          { type: 'n8n-nodes-base.httpRequest', parameters: {} },
        ],
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => workflowNoWebhook,
      } as any);

      await expect(client.runWorkflow('4')).rejects.toThrow(
        'Workflow cannot be executed: no webhook trigger found',
      );
    });

    it('should normalize path with leading slash', async () => {
      const client = createClient();

      const workflow: N8nWorkflow = {
        id: '5',
        name: 'Path Test',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: '/already-has-slash' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflow,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('5');

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[0]).toBe('https://n8n.example.com/webhook/already-has-slash');
    });

    it('should use auto-detected HTTP method from webhook node', async () => {
      const client = createClient();

      const workflow: N8nWorkflow = {
        id: '6',
        name: 'GET Webhook',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'get-endpoint', httpMethod: 'GET' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflow,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('6', { ignored: 'data' });

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[0]).toBe('https://n8n.example.com/webhook/get-endpoint');
      expect(webhookCall[1]?.method).toBe('GET');
    });

    it('should use webhookMethodOverride when provided', async () => {
      const client = createClient();

      const workflow: N8nWorkflow = {
        id: '7',
        name: 'Override Method',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'test-path', httpMethod: 'POST' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflow,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('7', undefined, undefined, 'PUT');

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[1]?.method).toBe('PUT');
    });

    it('should NOT send body for GET requests', async () => {
      const client = createClient();

      const workflow: N8nWorkflow = {
        id: '8',
        name: 'GET No Body',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'get-no-body', httpMethod: 'GET' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflow,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('8', { someData: 'value' });

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[1]?.method).toBe('GET');
      expect(webhookCall[1]?.body).toBeUndefined();
    });

    it('should send body for POST requests', async () => {
      const client = createClient();

      const workflow: N8nWorkflow = {
        id: '9',
        name: 'POST With Body',
        active: true,
        nodes: [
          {
            type: 'n8n-nodes-base.webhook',
            parameters: { path: 'post-body', httpMethod: 'POST' },
          },
        ],
      };

      fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => workflow,
        } as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        } as any);

      await client.runWorkflow('9', { key: 'value' });

      const webhookCall = fetch.mock.calls[1];
      expect(webhookCall[1]?.method).toBe('POST');
      expect(webhookCall[1]?.body).toBe(JSON.stringify({ key: 'value' }));
    });
  });
});
