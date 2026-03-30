# n8n Plugin (Frontend)

This plugin provides a UI to visualize and manage n8n workflows associated with entities in Backstage.

## Features

- **Entity Tab**: Adds an "n8n" tab to entity pages showing associated workflows
- **Workflow Table**: Displays workflows with status, last execution info, and actions
- **View Executions**: Modal to see recent execution history for any workflow
- **Run Workflow**: Execute workflows manually with environment selection (permission-controlled)
- **Multi-environment Support**: Switch between dev/prod environments

## Installation

The plugin is already installed in this Backstage app. If you need to add it to another app:

1. Add the dependency to `packages/app/package.json`:

```json
{
  "dependencies": {
    "@internal/backstage-plugin-n8n": "^0.1.0"
  }
}
```

2. Add the import to `packages/app/src/components/catalog/EntityPage.tsx`:

```tsx
import {
  EntityN8nContent,
  isN8nAvailable,
} from '@internal/backstage-plugin-n8n';
```

3. Add the Entity tab to your entity pages:

```tsx
<EntityLayout.Route
  path="/n8n"
  title="n8n"
  if={isN8nAvailable}
>
  <EntityN8nContent />
</EntityLayout.Route>
```

## Entity Annotations

To enable n8n for an entity, add the following annotations:

```yaml
metadata:
  annotations:
    # Required: Enable n8n integration
    n8n.io/enabled: "true"
    
    # Optional: List specific workflows (newline-separated)
    # If omitted, all workflows from n8n will be shown
    n8n.io/workflows: |
      order-sync
      notify-slack
    
    # Optional: Webhook path override (for triggering workflows)
    # Used when webhook path cannot be auto-detected from workflow nodes
    n8n.io/webhook-path: my-webhook-endpoint
    
    # Optional: HTTP method for webhook trigger
    # Valid values: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
    # Default: POST (or auto-detected from workflow webhook node)
    n8n.io/webhook-method: POST
```

## Configuration

The plugin requires backend configuration. See the backend plugin README for details.

## Permissions

The plugin respects the following permissions:

| Permission | Description |
|------------|-------------|
| `n8n.workflow.read` | Read workflows and executions |
| `n8n.workflow.run` | Execute workflows manually |

By default with `allow-all-policy`, all users can read and run workflows.

## Components

### `EntityN8nContent`

Main content component for entity pages. Shows:
- Environment selector dropdown
- Workflows table with status information
- Action buttons for viewing executions and running workflows

### `isN8nAvailable`

Helper function to check if n8n is available for an entity:

```tsx
import { isN8nAvailable } from '@internal/backstage-plugin-n8n';

// Use in EntitySwitch or conditional rendering
<EntityLayout.Route
  path="/n8n"
  title="n8n"
  if={isN8nAvailable}
>
  <EntityN8nContent />
</EntityLayout.Route>
```

## API Reference

### `N8nApi`

```typescript
interface N8nApi {
  getEnvironments(): Promise<string[]>;
  getWorkflows(env: string, workflowNames?: string[]): Promise<N8nWorkflowWithExecution[]>;
  getWorkflowExecutions(env: string, workflowId: string, limit?: number): Promise<N8nExecution[]>;
  runWorkflow(
    env: string,
    workflowId: string,
    data?: Record<string, unknown>,
    webhookPath?: string,    // Override webhook path
    webhookMethod?: string,  // Override HTTP method (GET, POST, PUT, etc.)
  ): Promise<N8nRunWorkflowResponse>;
}
```

Use with `useApi`:

```tsx
import { useApi } from '@backstage/core-plugin-api';
import { n8nApiRef } from '@internal/backstage-plugin-n8n';

const n8nApi = useApi(n8nApiRef);
const workflows = await n8nApi.getWorkflows('dev');
```

## Development

```bash
# From the repository root
yarn install
yarn dev
```

## License

Apache-2.0

