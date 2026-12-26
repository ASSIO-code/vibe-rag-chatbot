import type { DocumentStatus } from './types';

const ALLOWED_TRANSITIONS: Record<DocumentStatus, readonly DocumentStatus[]> = {
  pending: ['processing', 'failed'],
  processing: ['ready', 'failed'],
  failed: ['pending'],
  ready: ['processing'],
};

export function canTransitionDocumentStatus(
  from: DocumentStatus,
  to: DocumentStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}
