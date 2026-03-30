import { Grid, Box } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import Skeleton from '@material-ui/lab/Skeleton';
import { InfoCard } from '@backstage/core-components';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import AssessmentIcon from '@material-ui/icons/Assessment';
import { N8nWorkflowWithExecution } from '@internal/backstage-plugin-n8n-common';

const useStyles = makeStyles(theme => ({
  metricValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: theme.palette.text.primary,
  },
  metricLabel: {
    fontSize: '0.875rem',
    color: theme.palette.text.secondary,
  },
  cardContent: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
  },
  icon: {
    fontSize: '2.5rem',
    color: theme.palette.primary.main,
  },
  successIcon: {
    color: theme.palette.success.main,
  },
  activeIcon: {
    color: theme.palette.info.main,
  },
}));

export interface WorkflowMetricsCardsProps {
  workflows: N8nWorkflowWithExecution[];
  loading?: boolean;
}

interface WorkflowMetrics {
  total: number;
  active: number;
  successRate: number;
}

const calculateMetrics = (workflows: N8nWorkflowWithExecution[]): WorkflowMetrics => {
  const total = workflows.length;
  const active = workflows.filter(w => w.active).length;
  
  const workflowsWithExecutions = workflows.filter(w => w.lastExecution);
  const successfulExecutions = workflowsWithExecutions.filter(
    w => w.lastExecution?.status === 'success'
  ).length;
  
  const successRate = workflowsWithExecutions.length > 0
    ? Math.round((successfulExecutions / workflowsWithExecutions.length) * 100)
    : -1;

  return { total, active, successRate };
};

export const WorkflowMetricsCards = ({ workflows, loading }: WorkflowMetricsCardsProps) => {
  const classes = useStyles();
  const metrics = calculateMetrics(workflows);

  if (loading) {
    return (
      <Grid container spacing={3}>
        {[1, 2, 3].map(i => (
          <Grid item xs={12} md={4} key={i}>
            <InfoCard>
              <Box data-testid="metrics-skeleton" p={2}>
                <Skeleton variant="rect" width={100} height={40} />
                <Skeleton variant="text" width={80} />
              </Box>
            </InfoCard>
          </Grid>
        ))}
      </Grid>
    );
  }

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={4}>
        <InfoCard title="Total Workflows">
          <Box className={classes.cardContent}>
            <AssessmentIcon className={classes.icon} />
            <Box>
              <Box className={classes.metricValue}>{metrics.total}</Box>
            </Box>
          </Box>
        </InfoCard>
      </Grid>

      <Grid item xs={12} md={4}>
        <InfoCard title="Active Workflows">
          <Box className={classes.cardContent}>
            <PlayArrowIcon className={`${classes.icon} ${classes.activeIcon}`} />
            <Box>
              <Box className={classes.metricValue}>{metrics.active}</Box>
            </Box>
          </Box>
        </InfoCard>
      </Grid>

      <Grid item xs={12} md={4}>
        <InfoCard title="Success Rate">
          <Box className={classes.cardContent}>
            <CheckCircleIcon className={`${classes.icon} ${classes.successIcon}`} />
            <Box>
              <Box className={classes.metricValue}>
                {metrics.successRate >= 0 ? `${metrics.successRate}%` : 'N/A'}
              </Box>
            </Box>
          </Box>
        </InfoCard>
      </Grid>
    </Grid>
  );
};
