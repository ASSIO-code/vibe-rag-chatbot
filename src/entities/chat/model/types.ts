export type ChatRole = 'user' | 'assistant';

export interface SourceCitation {
  documentId: string;
  title: string;
  section: string | null;
  page: number | null;
  snippet: string;
}

export type FeedbackRating = 'up' | 'down';

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  sources: SourceCitation[];
  followUpSuggestions: string[];
  createdAt: string;
}
