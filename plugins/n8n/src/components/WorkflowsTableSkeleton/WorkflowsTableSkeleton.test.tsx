import { render, screen } from '@testing-library/react';
import { WorkflowsTableSkeleton } from './WorkflowsTableSkeleton';

describe('WorkflowsTableSkeleton', () => {
  it('renders skeleton rows', () => {
    render(<WorkflowsTableSkeleton />);
    
    const skeletonRows = screen.getAllByTestId('skeleton-row');
    expect(skeletonRows.length).toBeGreaterThanOrEqual(5);
  });

  it('renders with custom row count', () => {
    render(<WorkflowsTableSkeleton rowCount={3} />);
    
    const skeletonRows = screen.getAllByTestId('skeleton-row');
    expect(skeletonRows).toHaveLength(3);
  });
});
