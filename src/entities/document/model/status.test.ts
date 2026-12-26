import { describe, expect, it } from 'vitest';

import { canTransitionDocumentStatus } from './status';

describe('canTransitionDocumentStatus', () => {
  it('allows valid document lifecycle transitions', () => {
    expect(canTransitionDocumentStatus('pending', 'processing')).toBe(true);
    expect(canTransitionDocumentStatus('pending', 'failed')).toBe(true);
    expect(canTransitionDocumentStatus('processing', 'ready')).toBe(true);
    expect(canTransitionDocumentStatus('processing', 'failed')).toBe(true);
    expect(canTransitionDocumentStatus('failed', 'pending')).toBe(true);
    expect(canTransitionDocumentStatus('ready', 'processing')).toBe(true);
  });

  it('rejects invalid document lifecycle transitions', () => {
    expect(canTransitionDocumentStatus('pending', 'ready')).toBe(false);
    expect(canTransitionDocumentStatus('pending', 'pending')).toBe(false);
    expect(canTransitionDocumentStatus('processing', 'pending')).toBe(false);
    expect(canTransitionDocumentStatus('failed', 'ready')).toBe(false);
    expect(canTransitionDocumentStatus('ready', 'pending')).toBe(false);
    expect(canTransitionDocumentStatus('ready', 'failed')).toBe(false);
  });
});
