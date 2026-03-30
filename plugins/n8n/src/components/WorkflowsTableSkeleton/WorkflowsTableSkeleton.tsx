import { Box, Table, TableBody, TableCell, TableHead, TableRow } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import Skeleton from '@material-ui/lab/Skeleton';

const useStyles = makeStyles(theme => ({
  table: {
    minWidth: 650,
  },
  headerCell: {
    fontWeight: 'bold',
    backgroundColor: theme.palette.background.default,
  },
  skeletonCell: {
    padding: theme.spacing(1.5),
  },
}));

interface WorkflowsTableSkeletonProps {
  rowCount?: number;
}

export const WorkflowsTableSkeleton = ({ rowCount = 5 }: WorkflowsTableSkeletonProps) => {
  const classes = useStyles();

  return (
    <Box>
      <Table className={classes.table}>
        <TableHead>
          <TableRow>
            <TableCell className={classes.headerCell}>Workflow Name</TableCell>
            <TableCell className={classes.headerCell}>Active</TableCell>
            <TableCell className={classes.headerCell}>Tags</TableCell>
            <TableCell className={classes.headerCell}>Last Execution Status</TableCell>
            <TableCell className={classes.headerCell}>Last Execution Time</TableCell>
            <TableCell className={classes.headerCell}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {Array.from({ length: rowCount }).map((_, index) => (
            <TableRow key={index} data-testid="skeleton-row">
              <TableCell className={classes.skeletonCell}>
                <Skeleton variant="text" width={150} />
              </TableCell>
              <TableCell className={classes.skeletonCell}>
                <Skeleton variant="rect" width={60} height={24} />
              </TableCell>
              <TableCell className={classes.skeletonCell}>
                <Box display="flex" style={{ gap: 8 }}>
                  <Skeleton variant="rect" width={50} height={20} />
                  <Skeleton variant="rect" width={50} height={20} />
                </Box>
              </TableCell>
              <TableCell className={classes.skeletonCell}>
                <Skeleton variant="text" width={80} />
              </TableCell>
              <TableCell className={classes.skeletonCell}>
                <Skeleton variant="text" width={120} />
              </TableCell>
              <TableCell className={classes.skeletonCell}>
                <Box display="flex" style={{ gap: 8 }}>
                  <Skeleton variant="circle" width={32} height={32} />
                  <Skeleton variant="circle" width={32} height={32} />
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
};
