import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { Table, TableColumn, Progress, EmptyState } from '@backstage/core-components';
import { useApi } from '@backstage/core-plugin-api';
import { useAsync } from 'react-use';
import { N8nExecution } from '@internal/backstage-plugin-n8n-common';
import { n8nApiRef } from '../../api';
import { getStatusComponent } from '../../utils/statusMapping';

const useStyles = makeStyles(() => ({
  dialogContent: {
    minWidth: 600,
    minHeight: 400,
  },
}));

interface ExecutionsDialogProps {
  open: boolean;
  onClose: () => void;
  workflowId: string;
  workflowName: string;
  environment: string;
}

const formatDate = (dateString?: string): string => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString();
};

const formatDuration = (start?: string, end?: string): string => {
  if (!start || !end) return '-';
  const startDate = new Date(start);
  const endDate = new Date(end);
  const durationMs = endDate.getTime() - startDate.getTime();

  if (durationMs < 1000) {
    return `${durationMs}ms`;
  }
  if (durationMs < 60000) {
    return `${(durationMs / 1000).toFixed(1)}s`;
  }
  return `${(durationMs / 60000).toFixed(1)}m`;
};

export const ExecutionsDialog = ({
  open,
  onClose,
  workflowId,
  workflowName,
  environment,
}: ExecutionsDialogProps) => {
  const classes = useStyles();
  const n8nApi = useApi(n8nApiRef);

  const { value: executions, loading, error } = useAsync(async () => {
    if (!open || !workflowId) return [];
    return n8nApi.getWorkflowExecutions(environment, workflowId, 20);
  }, [open, workflowId, environment]);

  const columns: TableColumn<N8nExecution>[] = [
    {
      title: 'Execution ID',
      field: 'id',
    },
    {
      title: 'Status',
      field: 'status',
      render: (row: N8nExecution) => {
        const StatusComponent = getStatusComponent(row.status);
        return <StatusComponent>{row.status}</StatusComponent>;
      },
    },
    {
      title: 'Mode',
      field: 'mode',
    },
    {
      title: 'Started At',
      field: 'startedAt',
      render: (row: N8nExecution) => formatDate(row.startedAt),
    },
    {
      title: 'Duration',
      field: 'duration',
      render: (row: N8nExecution) =>
        formatDuration(row.startedAt, row.stoppedAt),
    },
  ];

  const renderContent = () => {
    if (loading) {
      return <Progress />;
    }

    if (error) {
      return (
        <Box p={2}>
          <Typography color="error">
            Failed to load executions: {error.message}
          </Typography>
        </Box>
      );
    }

    if (!executions || executions.length === 0) {
      return (
        <EmptyState
          missing="data"
          title="No executions yet"
          description="This workflow has not been executed yet. Run the workflow to see execution history here."
        />
      );
    }

    return (
      <Table
        options={{
          search: false,
          paging: true,
          pageSize: 10,
          padding: 'dense',
        }}
        columns={columns}
        data={executions}
      />
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      aria-labelledby="executions-dialog-title"
    >
      <DialogTitle id="executions-dialog-title">
        Executions: {workflowName}
        <Typography variant="body2" color="textSecondary">
          Environment: {environment}
        </Typography>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {renderContent()}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} color="primary">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
