/**
 * Represents an n8n workflow.
 * Compatible with both cloud and self-hosted versions.
 */
export interface N8nWorkflow {
  /** Unique workflow ID */
  id: string;
  /** Workflow name */
  name: string;
  /** Whether the workflow is active */
  active: boolean;
  /** Creation timestamp (optional in some versions) */
  createdAt?: string;
  /** Last update timestamp (optional in some versions) */
  updatedAt?: string;
  /** Workflow tags */
  tags?: N8nWorkflowTag[];
  /** Workflow nodes (self-hosted) */
  nodes?: unknown[];
  /** Workflow connections (self-hosted) */
  connections?: unknown;
  /** Workflow settings (self-hosted) */
  settings?: Record<string, unknown>;
}

/**
 * Workflow tag from n8n.
 */
export interface N8nWorkflowTag {
  id: string;
  name: string;
}

/**
 * Represents a webhook node in an n8n workflow.
 * Used for auto-detecting webhook paths for workflow execution.
 */
export interface N8nWebhookNode {
  /** Node type identifier */
  type: 'n8n-nodes-base.webhook';
  /** Webhook node parameters */
  parameters?: {
    /** Custom webhook path */
    path?: string;
    /** HTTP method for the webhook */
    httpMethod?: string;
  };
  /** Auto-generated webhook ID (used if path not specified) */
  webhookId?: string;
}

/**
 * Information extracted from a webhook node for triggering workflows.
 */
export interface WebhookInfo {
  /** Webhook path */
  path: string;
  /** HTTP method (default: POST) */
  method: string;
}

/**
 * Standard HTTP methods.
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

/**
 * HTTP methods that support request body.
 */
export const BODY_METHODS: HttpMethod[] = ['POST', 'PUT', 'PATCH', 'DELETE'];

/**
 * HTTP methods that should NOT have request body.
 */
export const NO_BODY_METHODS: HttpMethod[] = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Checks if an HTTP method supports request body.
 */
export function isBodyMethod(method: string): boolean {
  return BODY_METHODS.includes(method.toUpperCase() as HttpMethod);
}

/**
 * Represents an n8n workflow execution.
 * Compatible with both cloud and self-hosted versions.
 */
export interface N8nExecution {
  /** Unique execution ID */
  id: string;
  /** Whether the execution finished */
  finished?: boolean;
  /** Execution mode */
  mode?: string;
  /** Start timestamp */
  startedAt?: string;
  /** End timestamp */
  stoppedAt?: string;
  /** Workflow ID */
  workflowId?: string;
  /** Execution status */
  status: N8nExecutionStatus;
  /** Workflow data (self-hosted may include this) */
  workflowData?: {
    id?: string;
    name?: string;
  };
}

/**
 * Possible execution statuses.
 */
export type N8nExecutionStatus =
  | 'success'
  | 'error'
  | 'running'
  | 'waiting'
  | 'canceled'
  | 'unknown';

/**
 * Request to run a workflow.
 */
export interface N8nRunWorkflowRequest {
  /** Optional input data for the workflow */
  data?: Record<string, unknown>;
}

/**
 * Response from running a workflow.
 */
export interface N8nRunWorkflowResponse {
  /** Execution ID */
  executionId: string;
  /** Whether execution was started successfully */
  success: boolean;
}

/**
 * Workflow with additional metadata for display.
 */
export interface N8nWorkflowWithExecution extends N8nWorkflow {
  /** Last execution info */
  lastExecution?: N8nExecution;
}

/**
 * Available environments for n8n.
 */
export type N8nEnvironment = string;

/**
 * API response wrapper.
 */
export interface N8nApiResponse<T> {
  data: T;
}

/**
 * Paginated response from n8n API.
 */
export interface N8nPaginatedResponse<T> {
  data: T[];
  nextCursor?: string;
}

