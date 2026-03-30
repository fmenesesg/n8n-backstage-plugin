# n8n Common

Shared types, permissions, and utilities for the n8n plugin.

## Installation

This package is automatically installed as a dependency of both `@internal/backstage-plugin-n8n` and `@internal/backstage-plugin-n8n-backend`.

## Contents

### Types

```typescript
// Workflow types
interface N8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  tags?: N8nWorkflowTag[];
}

interface N8nWorkflowWithExecution extends N8nWorkflow {
  lastExecution?: N8nExecution;
}

// Execution types
interface N8nExecution {
  id: string;
  finished: boolean;
  mode: string;
  startedAt: string;
  stoppedAt?: string;
  workflowId: string;
  status: N8nExecutionStatus;
}

type N8nExecutionStatus =
  | 'success'
  | 'error'
  | 'running'
  | 'waiting'
  | 'canceled'
  | 'unknown';
```

### Permissions

```typescript
import {
  n8nWorkflowReadPermission,
  n8nWorkflowRunPermission,
  n8nPermissions,
} from '@internal/backstage-plugin-n8n-common';

// n8nWorkflowReadPermission - Permission to read workflows and executions
// n8nWorkflowRunPermission - Permission to execute workflows
// n8nPermissions - Array containing all n8n permissions
```

### Annotations

```typescript
import {
  N8N_ENABLED_ANNOTATION,
  N8N_WORKFLOWS_ANNOTATION,
  N8N_WEBHOOK_PATH_ANNOTATION,
  N8N_WEBHOOK_METHOD_ANNOTATION,
  parseWorkflowsAnnotation,
  isN8nEnabled,
} from '@internal/backstage-plugin-n8n-common';

// N8N_ENABLED_ANNOTATION = 'n8n.io/enabled'
// N8N_WORKFLOWS_ANNOTATION = 'n8n.io/workflows'
// N8N_WEBHOOK_PATH_ANNOTATION = 'n8n.io/webhook-path'
// N8N_WEBHOOK_METHOD_ANNOTATION = 'n8n.io/webhook-method'

// Helper functions
const workflows = parseWorkflowsAnnotation('workflow1\nworkflow2');
// Returns: ['workflow1', 'workflow2']

const enabled = isN8nEnabled({ 'n8n.io/enabled': 'true' });
// Returns: true
```

### Webhook Types

```typescript
import {
  WebhookInfo,
  HttpMethod,
  BODY_METHODS,
  NO_BODY_METHODS,
  isBodyMethod,
} from '@internal/backstage-plugin-n8n-common';

// WebhookInfo - extracted webhook configuration
interface WebhookInfo {
  path: string;
  method: string;
}

// HttpMethod - valid HTTP methods for webhooks
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

// BODY_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']
// NO_BODY_METHODS = ['GET', 'HEAD', 'OPTIONS']

// Helper to check if method supports request body
isBodyMethod('POST'); // true
isBodyMethod('GET');  // false
```

## License

Apache-2.0

