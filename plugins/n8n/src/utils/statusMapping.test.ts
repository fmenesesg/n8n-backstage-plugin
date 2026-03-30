import {
  StatusOK,
  StatusError,
  StatusRunning,
  StatusPending,
  StatusAborted,
} from '@backstage/core-components';
import { statusComponentMap, getStatusComponent } from './statusMapping';

describe('statusMapping', () => {
  describe('statusComponentMap', () => {
    it('maps success to StatusOK', () => {
      expect(statusComponentMap.success).toBe(StatusOK);
    });

    it('maps error to StatusError', () => {
      expect(statusComponentMap.error).toBe(StatusError);
    });

    it('maps running to StatusRunning', () => {
      expect(statusComponentMap.running).toBe(StatusRunning);
    });

    it('maps waiting to StatusPending', () => {
      expect(statusComponentMap.waiting).toBe(StatusPending);
    });

    it('maps canceled to StatusAborted', () => {
      expect(statusComponentMap.canceled).toBe(StatusAborted);
    });

    it('maps unknown to StatusPending', () => {
      expect(statusComponentMap.unknown).toBe(StatusPending);
    });
  });

  describe('getStatusComponent', () => {
    it('returns correct component for known status', () => {
      expect(getStatusComponent('success')).toBe(StatusOK);
      expect(getStatusComponent('error')).toBe(StatusError);
    });

    it('returns StatusPending for unknown status', () => {
      expect(getStatusComponent('unknown')).toBe(StatusPending);
    });
  });
});
