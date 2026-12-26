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
  isSafeExternalUrl,
  isSupportedDocumentFile,
  MAX_FILE_SIZE_BYTES,
  stripHtmlToText,
  validateDocumentInput,
} from './model/validation';
