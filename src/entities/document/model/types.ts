export type DocumentSourceType = 'file' | 'url' | 'text';

export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'failed';

export interface DocumentMetadata {
  title: string;
  category: string;
  department: string;
  version: string;
  referenceDate: string;
}

export interface DocumentRecord {
  id: string;
  sourceType: DocumentSourceType;
  status: DocumentStatus;
  metadata: DocumentMetadata;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}
