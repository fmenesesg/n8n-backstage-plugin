import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import Alert from '@material-ui/lab/Alert';
import WarningIcon from '@material-ui/icons/Warning';
import { useApi } from '@backstage/core-plugin-api';
import { useAsync } from 'react-use';
import { n8nApiRef } from '../../api';

const useStyles = makeStyles(theme => ({
  warningBox: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.warning.light,
    borderRadius: theme.shape.borderRadius,
    marginBottom: theme.spacing(2),
  },
  warningIcon: {
    color: theme.palette.warning.dark,
  },
  envSelector: {
    marginTop: theme.spacing(2),
    minWidth: 200,
  },
  successMessage: {
    marginTop: theme.spacing(2),
  },
}));

interface RunWorkflowDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  workflowId: string;
  workflowName: string;
  environment: string;
}

export const RunWorkflowDialog = ({
  open,
  onClose,
  onSuccess,
  workflowId,
  workflowName,
  environment: initialEnvironment,
}: RunWorkflowDialogProps) => {
  const classes = useStyles();
  const n8nApi = useApi(n8nApiRef);

  const [selectedEnv, setSelectedEnv] = useState(initialEnvironment);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fetch environments for selector
  const { value: environments } = useAsync(async () => {
    return n8nApi.getEnvironments();
  }, [n8nApi]);

  const handleEnvChange = (event: React.ChangeEvent<{ value: unknown }>) => {
    setSelectedEnv(event.target.value as string);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await n8nApi.runWorkflow(selectedEnv, workflowId);
      if (result.success) {
        setSuccess(`Workflow started! Execution ID: ${result.executionId}`);
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else {
        setError('Failed to start workflow');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setIsRunning(false);
    }
  };

  const handleClose = () => {
    setError(null);
    setSuccess(null);
    setIsRunning(false);
    onClose();
  };

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setSelectedEnv(initialEnvironment);
      setError(null);
      setSuccess(null);
      setIsRunning(false);
    }
  }, [open, initialEnvironment]);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="run-workflow-dialog-title"
    >
      <DialogTitle id="run-workflow-dialog-title">
        Run Workflow: {workflowName}
      </DialogTitle>

      <DialogContent>
        <Box className={classes.warningBox}>
          <WarningIcon className={classes.warningIcon} />
          <Typography variant="body2">
            You are about to manually execute this workflow. This action will
            trigger the workflow immediately in the selected environment.
          </Typography>
        </Box>

        <Typography variant="body1" gutterBottom>
          <strong>Workflow:</strong> {workflowName}
        </Typography>

        <FormControl
          variant="outlined"
          className={classes.envSelector}
          fullWidth
        >
          <InputLabel id="run-env-select-label">Target Environment</InputLabel>
          <Select
            labelId="run-env-select-label"
            value={selectedEnv}
            onChange={handleEnvChange}
            label="Target Environment"
            disabled={isRunning}
          >
            {environments?.map(env => (
              <MenuItem key={env} value={env}>
                {env}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {error && (
          <Alert severity="error" className={classes.successMessage}>
            <Typography variant="body2" gutterBottom>
              <strong>Error:</strong> {error}
            </Typography>
            {error.includes('no webhook trigger found') && (
              <Typography variant="body2" color="textSecondary">
                This workflow doesn't have a Webhook trigger node. To run workflows
                from Backstage, either:
                <ul style={{ margin: '8px 0 0 0', paddingLeft: 20 }}>
                  <li>Add a Webhook trigger node to the workflow in n8n</li>
                  <li>
                    Add the <code>n8n.io/webhook-path</code> annotation to your
                    entity with the webhook path
                  </li>
                </ul>
              </Typography>
            )}
          </Alert>
        )}

        {success && (
          <Alert severity="success" className={classes.successMessage}>
            {success}
          </Alert>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isRunning}>
          Cancel
        </Button>
        <Button
          onClick={handleRun}
          color="primary"
          variant="contained"
          disabled={isRunning || !!success}
          startIcon={isRunning ? <CircularProgress size={20} /> : null}
        >
          {isRunning ? 'Running...' : 'Confirm & Run'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

