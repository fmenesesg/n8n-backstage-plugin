import { useState } from 'react';
import {
  IconButton,
  Tooltip,
  Chip,
  Box,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import HistoryIcon from '@material-ui/icons/History';
import RefreshIcon from '@material-ui/icons/Refresh';
import { Table, TableColumn, EmptyState } from '@backstage/core-components';
import { usePermission } from '@backstage/plugin-permission-react';
import {
  N8nWorkflowWithExecution,
  n8nWorkflowRunPermission,
} from '@internal/backstage-plugin-n8n-common';
import { ExecutionsDialog } from '../ExecutionsDialog';
import { RunWorkflowDialog } from '../RunWorkflowDialog';
import { getStatusComponent } from '../../utils/statusMapping';

const useStyles = makeStyles(theme => ({
  statusChip: {
    minWidth: 80,
  },
  activeChip: {
    backgroundColor: theme.palette.success.main,
    color: theme.palette.success.contrastText,
  },
  inactiveChip: {
    backgroundColor: theme.palette.grey[500],
    color: theme.palette.common.white,
  },
  actions: {
    display: 'flex',
    gap: theme.spacing(0.5),
  },
  tagsContainer: {
    display: 'flex',
    gap: theme.spacing(0.5),
    flexWrap: 'wrap',
  },
  tagChip: {
    height: 20,
    fontSize: '0.75rem',
  },
  moreTag: {
    height: 20,
    fontSize: '0.75rem',
    backgroundColor: theme.palette.grey[300],
  },
}));

interface WorkflowsTableProps {
  workflows: N8nWorkflowWithExecution[];
  environment: string;
  onRefresh: () => void;
}

const MAX_VISIBLE_TAGS = 3;

const formatDate = (dateString?: string): string => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString();
};

export const WorkflowsTable = ({
  workflows,
  environment,
  onRefresh,
}: WorkflowsTableProps) => {
  const classes = useStyles();

  const [executionsDialog, setExecutionsDialog] = useState<{
    open: boolean;
    workflowId: string;
    workflowName: string;
  }>({ open: false, workflowId: '', workflowName: '' });

  const [runDialog, setRunDialog] = useState<{
    open: boolean;
    workflowId: string;
    workflowName: string;
  }>({ open: false, workflowId: '', workflowName: '' });

  // Check run permission
  const { allowed: canRunWorkflow } = usePermission({
    permission: n8nWorkflowRunPermission,
  });

  const handleOpenExecutions = (workflowId: string, workflowName: string) => {
    setExecutionsDialog({ open: true, workflowId, workflowName });
  };

  const handleCloseExecutions = () => {
    setExecutionsDialog({ open: false, workflowId: '', workflowName: '' });
  };

  const handleOpenRun = (workflowId: string, workflowName: string) => {
    setRunDialog({ open: true, workflowId, workflowName });
  };

  const handleCloseRun = () => {
    setRunDialog({ open: false, workflowId: '', workflowName: '' });
  };

  const handleRunComplete = () => {
    handleCloseRun();
    onRefresh();
  };

  const columns: TableColumn<N8nWorkflowWithExecution>[] = [
    {
      title: 'Workflow Name',
      field: 'name',
      highlight: true,
    },
    {
      title: 'Active',
      field: 'active',
      render: (row: N8nWorkflowWithExecution) => (
        <Chip
          size="small"
          label={row.active ? 'Active' : 'Inactive'}
          className={`${classes.statusChip} ${row.active ? classes.activeChip : classes.inactiveChip}`}
        />
      ),
    },
    {
      title: 'Tags',
      field: 'tags',
      render: (row: N8nWorkflowWithExecution) => {
        const tags = row.tags || [];
        if (tags.length === 0) return null;

        const visibleTags = tags.slice(0, MAX_VISIBLE_TAGS);
        const remainingCount = tags.length - MAX_VISIBLE_TAGS;

        return (
          <Box className={classes.tagsContainer}>
            {visibleTags.map(tag => (
              <Chip
                key={tag.id}
                label={tag.name}
                size="small"
                className={classes.tagChip}
              />
            ))}
            {remainingCount > 0 && (
              <Chip
                label={`+${remainingCount} more`}
                size="small"
                className={classes.moreTag}
              />
            )}
          </Box>
        );
      },
    },
    {
      title: 'Last Execution Status',
      field: 'lastExecution.status',
      render: (row: N8nWorkflowWithExecution) => {
        const status = row.lastExecution?.status;
        if (!status) return '-';

        const StatusComponent = getStatusComponent(status);
        return <StatusComponent>{status}</StatusComponent>;
      },
    },
    {
      title: 'Last Execution Time',
      field: 'lastExecution.startedAt',
      render: (row: N8nWorkflowWithExecution) =>
        formatDate(row.lastExecution?.startedAt),
    },
    {
      title: 'Actions',
      field: 'actions',
      render: (row: N8nWorkflowWithExecution) => (
        <Box className={classes.actions}>
          <Tooltip title="View executions">
            <IconButton
              size="small"
              onClick={() => handleOpenExecutions(row.id, row.name)}
            >
              <HistoryIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {canRunWorkflow && (
            <Tooltip title="Run workflow">
              <IconButton
                size="small"
                onClick={() => handleOpenRun(row.id, row.name)}
                disabled={!row.active}
              >
                <PlayArrowIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  if (workflows.length === 0) {
    return (
      <EmptyState
        missing="data"
        title="No workflows found"
        description="No n8n workflows match the current filter. Check your n8n instance or entity configuration."
        action={
          <IconButton onClick={onRefresh} title="Refresh">
            <RefreshIcon />
          </IconButton>
        }
      />
    );
  }

  return (
    <>
      <Table
        title="Workflows"
        options={{
          search: true,
          paging: true,
          pageSize: 10,
          pageSizeOptions: [5, 10, 20],
        }}
        columns={columns}
        data={workflows}
        actions={[
          {
            icon: () => <RefreshIcon />,
            tooltip: 'Refresh',
            isFreeAction: true,
            onClick: onRefresh,
          },
        ]}
      />

      <ExecutionsDialog
        open={executionsDialog.open}
        onClose={handleCloseExecutions}
        workflowId={executionsDialog.workflowId}
        workflowName={executionsDialog.workflowName}
        environment={environment}
      />

      <RunWorkflowDialog
        open={runDialog.open}
        onClose={handleCloseRun}
        onSuccess={handleRunComplete}
        workflowId={runDialog.workflowId}
        workflowName={runDialog.workflowName}
        environment={environment}
      />
    </>
  );
};

