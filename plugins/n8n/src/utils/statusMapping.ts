import {
  StatusOK,
  StatusError,
  StatusRunning,
  StatusPending,
  StatusAborted,
} from '@backstage/core-components';
import { N8nExecutionStatus } from '@internal/backstage-plugin-n8n-common';

export const statusComponentMap: Record<
  N8nExecutionStatus,
  typeof StatusOK | typeof StatusError | typeof StatusRunning | typeof StatusPending | typeof StatusAborted
> = {
  success: StatusOK,
  error: StatusError,
  running: StatusRunning,
  waiting: StatusPending,
  canceled: StatusAborted,
  unknown: StatusPending,
};

export const getStatusComponent = (status: N8nExecutionStatus) => {
  return statusComponentMap[status] || StatusPending;
};
