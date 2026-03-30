import { createPermission } from '@backstage/plugin-permission-common';

/**
 * Permission to read n8n workflows and executions.
 */
export const n8nWorkflowReadPermission = createPermission({
  name: 'n8n.workflow.read',
  attributes: { action: 'read' },
});

/**
 * Permission to execute n8n workflows.
 */
export const n8nWorkflowRunPermission = createPermission({
  name: 'n8n.workflow.run',
  attributes: { action: 'update' },
});

/**
 * All n8n permissions.
 */
export const n8nPermissions = [
  n8nWorkflowReadPermission,
  n8nWorkflowRunPermission,
];

