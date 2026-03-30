# n8n Backend Plugin

This backend plugin provides the API endpoints for the n8n integration in Backstage.

## Features

- **Multi-environment Support**: Configure multiple n8n instances (dev, prod, etc.)
- **Secure API Communication**: API keys are kept server-side, never exposed to frontend
- **Permission Integration**: Respects Backstage permission framework
- **RESTful Endpoints**: Clean API for workflows and executions

## Installation

The plugin is already installed in this Backstage app. If you need to add it to another app:

1. Add the dependency to `packages/backend/package.json`:

```json
{
  "dependencies": {
    "@internal/backstage-plugin-n8n-backend": "^0.1.0"
  }
}
```

2. Register the plugin in `packages/backend/src/index.ts`:

```typescript
backend.add(import('@internal/backstage-plugin-n8n-backend'));
```

## Configuration

Add the following to your `app-config.yaml`:

```yaml
n8n:
  environments:
    dev:
      baseUrl: ${N8N_DEV_BASE_URL}
      apiKey: ${N8N_DEV_API_KEY}
    prod:
      baseUrl: ${N8N_PROD_BASE_URL}
      apiKey: ${N8N_PROD_API_KEY}
```

### Configuration Options

| Option | Description | Required |
|--------|-------------|----------|
| `baseUrl` | The base URL of your n8n instance | Yes |
| `apiKey` | API key for n8n authentication | Yes |

### Environment Variables

For security, use environment variables for sensitive values:

```bash
export N8N_DEV_BASE_URL=https://n8n-dev.example.com
export N8N_DEV_API_KEY=your-dev-api-key
export N8N_PROD_BASE_URL=https://n8n-prod.example.com
export N8N_PROD_API_KEY=your-prod-api-key
```

## API Endpoints

### GET `/api/n8n/health`

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "environments": ["dev", "prod"]
}
```

### GET `/api/n8n/environments`

Returns available n8n environments.

**Response:**
```json
{
  "environments": ["dev", "prod"]
}
```

### GET `/api/n8n/workflows`

Fetches workflows from n8n.

**Query Parameters:**
- `env` (required): Environment name
- `names` (optional): Comma-separated workflow names to filter

**Response:**
```json
{
  "workflows": [
    {
      "id": "1",
      "name": "order-sync",
      "active": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-02T00:00:00.000Z",
      "lastExecution": {
        "id": "123",
        "status": "success",
        "startedAt": "2024-01-02T12:00:00.000Z",
        "stoppedAt": "2024-01-02T12:00:05.000Z"
      }
    }
  ]
}
```

### GET `/api/n8n/workflows/:id/executions`

Fetches executions for a workflow.

**Query Parameters:**
- `env` (required): Environment name
- `limit` (optional): Number of executions to return (default: 10)

**Response:**
```json
{
  "executions": [
    {
      "id": "123",
      "finished": true,
      "mode": "manual",
      "startedAt": "2024-01-02T12:00:00.000Z",
      "stoppedAt": "2024-01-02T12:00:05.000Z",
      "workflowId": "1",
      "status": "success"
    }
  ]
}
```

### POST `/api/n8n/workflows/:id/run`

Executes a workflow by triggering its webhook.

**Query Parameters:**
- `env` (required): Environment name
- `webhookPath` (optional): Override the webhook path (auto-detected from workflow if not provided)
- `webhookMethod` (optional): Override the HTTP method (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS)

**Request Body (optional):**
```json
{
  "data": {
    "customInput": "value"
  }
}
```

> **Note:** For GET, HEAD, and OPTIONS requests, the body is automatically omitted per HTTP specification.

**Response:**
```json
{
  "executionId": "webhook-triggered",
  "success": true
}
```

**How Workflow Triggering Works:**

1. The plugin fetches the workflow details from n8n
2. It auto-detects the webhook path and HTTP method from the workflow's webhook node
3. Falls back to `webhookPath`/`webhookMethod` query params if provided
4. Calls the appropriate webhook URL:
   - Active workflows: `/webhook/{path}`
   - Inactive workflows: `/webhook-test/{path}` (for testing)

## Permissions

The plugin defines two permissions:

| Permission | Description | Default |
|------------|-------------|---------|
| `n8n.workflow.read` | Read workflows and executions | Allow all |
| `n8n.workflow.run` | Execute workflows | Allow all (customize as needed) |

To customize permissions, create a custom permission policy. Example:

```typescript
// In your permission backend module
import { n8nWorkflowRunPermission } from '@internal/backstage-plugin-n8n-common';

// Only allow specific groups to run workflows
if (permission === n8nWorkflowRunPermission) {
  const isInGroup = await checkUserGroup(user, 'platform-admins');
  return isInGroup ? AuthorizeResult.ALLOW : AuthorizeResult.DENY;
}
```

## N8nClient

For programmatic access, use the `N8nClient` class:

```typescript
import { N8nClient } from '@internal/backstage-plugin-n8n-backend';

const client = new N8nClient({
  baseUrl: 'https://n8n.example.com',
  apiKey: 'your-api-key',
  logger: logger,
});

// Get all workflows
const workflows = await client.getWorkflows();

// Run a workflow (auto-detects webhook path and HTTP method)
const result = await client.runWorkflow('workflow-id', { customData: 'value' });

// Run with custom webhook path override
const result2 = await client.runWorkflow('workflow-id', { data: 'value' }, 'custom-path');

// Run with custom HTTP method override
const result3 = await client.runWorkflow('workflow-id', undefined, undefined, 'GET');
```

### Webhook Detection

The client automatically detects webhook configuration from workflow nodes:

```typescript
// Internally, the client extracts webhook info:
// - path: from webhook node's parameters.path or webhookId
// - method: from webhook node's parameters.httpMethod (defaults to POST)

// For GET/HEAD/OPTIONS requests, request body is automatically omitted
```

## n8n API Requirements

This plugin uses the n8n REST API. Ensure your n8n instance has:

1. **API enabled** in n8n settings
2. **API key generated** for authentication
3. **Network access** from Backstage to n8n

Refer to the [n8n API documentation](https://docs.n8n.io/api/) for more details.

## Development

```bash
# From the repository root
yarn install
yarn dev
```

## License

Apache-2.0

