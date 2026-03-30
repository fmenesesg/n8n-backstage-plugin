import { useState } from 'react';
import {
  Box,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import Alert from '@material-ui/lab/Alert';
import {
  InfoCard,
  ResponseErrorPanel,
  MissingAnnotationEmptyState,
} from '@backstage/core-components';
import { useEntity } from '@backstage/plugin-catalog-react';
import { useApi } from '@backstage/core-plugin-api';
import { useAsync, useAsyncRetry } from 'react-use';
import {
  parseWorkflowsAnnotation,
  N8N_WORKFLOWS_ANNOTATION,
  N8N_ENABLED_ANNOTATION,
} from '@internal/backstage-plugin-n8n-common';
import { n8nApiRef } from '../../api';
import { WorkflowsTable } from '../WorkflowsTable';
import { WorkflowMetricsCards } from '../WorkflowMetricsCards';
import { WorkflowsTableSkeleton } from '../WorkflowsTableSkeleton';

const useStyles = makeStyles(theme => ({
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
  },
  envSelector: {
    minWidth: 200,
  },
  metricsSection: {
    marginBottom: theme.spacing(3),
  },
  tableSection: {
    marginTop: theme.spacing(2),
  },
}));

/**
 * Main content component for displaying n8n workflows in an entity page.
 */
export const EntityN8nContent = () => {
  const classes = useStyles();
  const { entity } = useEntity();
  const n8nApi = useApi(n8nApiRef);

  const [selectedEnv, setSelectedEnv] = useState<string>('');

  const isN8nEnabled = entity.metadata.annotations?.[N8N_ENABLED_ANNOTATION] === 'true';

  if (!isN8nEnabled) {
    return (
      <MissingAnnotationEmptyState
        annotation={N8N_ENABLED_ANNOTATION}
        readMoreUrl="https://backstage.io/docs/features/software-catalog/well-known-annotations"
      />
    );
  }

  const workflowNames = parseWorkflowsAnnotation(
    entity.metadata.annotations?.[N8N_WORKFLOWS_ANNOTATION],
  );

  const {
    value: environments,
    loading: envsLoading,
    error: envsError,
  } = useAsync(async () => {
    const envs = await n8nApi.getEnvironments();
    if (envs.length > 0 && !selectedEnv) {
      setSelectedEnv(envs[0]);
    }
    return envs;
  }, [n8nApi]);

  const {
    value: workflows,
    loading: workflowsLoading,
    error: workflowsError,
    retry: refreshWorkflows,
  } = useAsyncRetry(async () => {
    if (!selectedEnv) {
      return [];
    }
    return n8nApi.getWorkflows(selectedEnv, workflowNames);
  }, [n8nApi, selectedEnv, workflowNames.join(',')]);

  if (envsLoading) {
    return (
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Box className={classes.metricsSection}>
            <WorkflowMetricsCards workflows={[]} loading />
          </Box>
        </Grid>
        <Grid item xs={12}>
          <InfoCard title="n8n Workflows">
            <WorkflowsTableSkeleton />
          </InfoCard>
        </Grid>
      </Grid>
    );
  }

  if (envsError) {
    return <ResponseErrorPanel error={envsError} />;
  }

  if (!environments || environments.length === 0) {
    return (
      <Alert severity="warning">
        No n8n environments configured. Please add configuration under
        <code> n8n.environments</code> in your app-config.yaml.
      </Alert>
    );
  }

  const handleEnvChange = (event: React.ChangeEvent<{ value: unknown }>) => {
    setSelectedEnv(event.target.value as string);
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Box className={classes.metricsSection}>
          <WorkflowMetricsCards 
            workflows={workflows || []} 
            loading={workflowsLoading} 
          />
        </Box>
      </Grid>

      <Grid item xs={12}>
        <InfoCard title="n8n Workflows">
          <Box className={classes.header}>
            <Typography variant="body2" color="textSecondary">
              {workflowNames.length > 0
                ? `Showing ${workflowNames.length} configured workflow(s)`
                : 'Showing all workflows'}
            </Typography>

            <FormControl variant="outlined" className={classes.envSelector} size="small">
              <InputLabel id="env-select-label">Environment</InputLabel>
              <Select
                labelId="env-select-label"
                value={selectedEnv}
                onChange={handleEnvChange}
                label="Environment"
              >
                {environments.map(env => (
                  <MenuItem key={env} value={env}>
                    {env}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box className={classes.tableSection}>
            {workflowsError && <ResponseErrorPanel error={workflowsError} />}

            {workflowsLoading && <WorkflowsTableSkeleton />}

            {!workflowsLoading && !workflowsError && workflows && (
              <WorkflowsTable
                workflows={workflows}
                environment={selectedEnv}
                onRefresh={refreshWorkflows}
              />
            )}
          </Box>
        </InfoCard>
      </Grid>
    </Grid>
  );
};
