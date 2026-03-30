import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { WorkflowMetricsCards } from './WorkflowMetricsCards';
import { N8nWorkflowWithExecution } from '@internal/backstage-plugin-n8n-common';

const mockWorkflows: N8nWorkflowWithExecution[] = [
  {
    id: '1',
    name: 'Workflow 1',
    active: true,
    lastExecution: { id: 'e1', status: 'success' },
  },
  {
    id: '2',
    name: 'Workflow 2',
    active: true,
    lastExecution: { id: 'e2', status: 'success' },
  },
  {
    id: '3',
    name: 'Workflow 3',
    active: false,
    lastExecution: { id: 'e3', status: 'error' },
  },
  {
    id: '4',
    name: 'Workflow 4',
    active: false,
    lastExecution: undefined,
  },
];

describe('WorkflowMetricsCards', () => {
  it('renders total workflows count', () => {
    render(<WorkflowMetricsCards workflows={mockWorkflows} />);
    
    expect(screen.getByText('Total Workflows')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('renders active workflows count', () => {
    render(<WorkflowMetricsCards workflows={mockWorkflows} />);
    
    expect(screen.getByText('Active Workflows')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('renders success rate percentage', () => {
    render(<WorkflowMetricsCards workflows={mockWorkflows} />);
    
    expect(screen.getByText('Success Rate')).toBeInTheDocument();
    expect(screen.getByText('67%')).toBeInTheDocument();
  });

  it('renders zero values when no workflows', () => {
    render(<WorkflowMetricsCards workflows={[]} />);
    
    const zeros = screen.getAllByText('0');
    expect(zeros.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading prop is true', () => {
    render(<WorkflowMetricsCards workflows={[]} loading />);
    
    expect(screen.getAllByTestId('metrics-skeleton')).toHaveLength(3);
  });
});
