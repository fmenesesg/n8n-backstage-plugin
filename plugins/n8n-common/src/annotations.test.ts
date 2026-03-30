import {
  N8N_ENABLED_ANNOTATION,
  N8N_WORKFLOWS_ANNOTATION,
  N8N_WEBHOOK_PATH_ANNOTATION,
  N8N_WEBHOOK_METHOD_ANNOTATION,
  parseWorkflowsAnnotation,
  isN8nEnabled,
} from './annotations';

describe('annotations', () => {
  describe('annotation constants', () => {
    it('should export N8N_ENABLED_ANNOTATION', () => {
      expect(N8N_ENABLED_ANNOTATION).toBe('n8n.io/enabled');
    });

    it('should export N8N_WORKFLOWS_ANNOTATION', () => {
      expect(N8N_WORKFLOWS_ANNOTATION).toBe('n8n.io/workflows');
    });

    it('should export N8N_WEBHOOK_PATH_ANNOTATION', () => {
      expect(N8N_WEBHOOK_PATH_ANNOTATION).toBe('n8n.io/webhook-path');
    });

    it('should export N8N_WEBHOOK_METHOD_ANNOTATION', () => {
      expect(N8N_WEBHOOK_METHOD_ANNOTATION).toBe('n8n.io/webhook-method');
    });
  });

  describe('parseWorkflowsAnnotation', () => {
    it('should return empty array for undefined', () => {
      expect(parseWorkflowsAnnotation(undefined)).toEqual([]);
    });

    it('should parse newline-separated workflow names', () => {
      const input = 'workflow1\nworkflow2\nworkflow3';
      expect(parseWorkflowsAnnotation(input)).toEqual([
        'workflow1',
        'workflow2',
        'workflow3',
      ]);
    });

    it('should trim whitespace and filter empty lines', () => {
      const input = '  workflow1  \n\n  workflow2  \n  ';
      expect(parseWorkflowsAnnotation(input)).toEqual(['workflow1', 'workflow2']);
    });
  });

  describe('isN8nEnabled', () => {
    it('should return false for undefined annotations', () => {
      expect(isN8nEnabled(undefined)).toBe(false);
    });

    it('should return true when n8n.io/enabled is "true"', () => {
      expect(isN8nEnabled({ 'n8n.io/enabled': 'true' })).toBe(true);
    });

    it('should return false for other values', () => {
      expect(isN8nEnabled({ 'n8n.io/enabled': 'false' })).toBe(false);
      expect(isN8nEnabled({})).toBe(false);
    });
  });
});
