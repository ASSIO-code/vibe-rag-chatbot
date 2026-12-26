import 'server-only';

export { createGeminiEmbedder } from './api/embedder.server';
export { extractTextFromFile } from './api/file-parser.server';
export { ingestDocument } from './api/ingest.server';
export {
  deleteAdminDocument,
  getAdminDocumentDetail,
  listAdminDocuments,
  verifyDocumentSearch,
} from './api/manage.server';
export { createSupabaseIngestRepository } from './api/repository.server';
export {
  isSupportedDocumentFile,
  validateDocumentInput,
} from './model/validation';
