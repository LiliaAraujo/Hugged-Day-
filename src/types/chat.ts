export type PersonalityMode = 'hugged';

export type ThinkingDepth = 'low' | 'medium' | 'high';

export type AttachmentKind = 'image' | 'document' | 'text';

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  dataBase64: string;
  sizeBytes: number;
  kind: AttachmentKind;
  previewUrl?: string;
}

export interface CitationSource {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  mode?: PersonalityMode;
  thinkingDepth?: ThinkingDepth;
  webSearch?: boolean;
  attachments?: AttachmentItem[];
  sources?: CitationSource[];
  thoughtSummary?: string;
  interactionId?: string;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  mode: PersonalityMode;
  thinkingDepth: ThinkingDepth;
  webSearch: boolean;
  lastInteractionId?: string;
  messages: ChatMessage[];
}

export interface ModeDefinition {
  id: PersonalityMode;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
}
