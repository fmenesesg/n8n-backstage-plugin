/**
 * Annotation to enable n8n integration for an entity.
 * Value should be "true" to enable.
 */
export const N8N_ENABLED_ANNOTATION = 'n8n.io/enabled';

/**
 * Annotation containing workflow names associated with the entity.
 * Value should be a newline-separated list of workflow names.
 *
 * @example
 * ```yaml
 * metadata:
 *   annotations:
 *     n8n.io/workflows: |
 *       order-sync
 *       notify-slack
 * ```
 */
export const N8N_WORKFLOWS_ANNOTATION = 'n8n.io/workflows';

/**
 * Annotation for specifying the webhook path to trigger a workflow.
 * Used as fallback when webhook path cannot be auto-detected from workflow nodes.
 *
 * @example
 * ```yaml
 * metadata:
 *   annotations:
 *     n8n.io/webhook-path: my-webhook-endpoint
 * ```
 */
export const N8N_WEBHOOK_PATH_ANNOTATION = 'n8n.io/webhook-path';

/**
 * Annotation for specifying the HTTP method for webhook triggers.
 * Used as fallback when HTTP method cannot be auto-detected from workflow nodes.
 * Valid values: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
 * Default: POST
 *
 * @example
 * ```yaml
 * metadata:
 *   annotations:
 *     n8n.io/webhook-method: GET
 * ```
 */
export const N8N_WEBHOOK_METHOD_ANNOTATION = 'n8n.io/webhook-method';

/**
 * Parses the workflows annotation value into an array of workflow names.
 */
export function parseWorkflowsAnnotation(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return value
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
}

/**
 * Checks if n8n is enabled for an entity.
 */
export function isN8nEnabled(annotations: Record<string, string> | undefined): boolean {
  return annotations?.[N8N_ENABLED_ANNOTATION] === 'true';
}

