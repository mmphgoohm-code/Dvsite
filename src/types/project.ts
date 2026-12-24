export type DeviceType = 'desktop' | 'mobile';

export type PaletteId =
  | 'obsidian-gold'
  | 'ivory-gold'
  | 'royal-yellow'
  | 'midnight-amber'
  | 'charcoal-cream'
  | 'graphite-champagne';

export type TemplateId =
  | 'editorial-commerce'
  | 'corporate-grid'
  | 'minimal-portfolio'
  | 'saas-showcase'
  | 'landing-funnel'
  | 'booking-studio';

export type RequestStatus = 'new' | 'reviewing' | 'in_progress' | 'completed';

export interface PaletteOption {
  id: PaletteId;
  name: string;
  colors: [string, string, string, string];
  bg: string;
  surface: string;
  accent: string;
  text: string;
}

export interface TemplateOption {
  id: TemplateId;
  name: string;
  category: string;
  image?: string;
}

export interface WebsiteRequestRecord {
  id: string;
  clientName: string;
  clientEmail: string;
  whatsapp: string;
  projectName?: string;
  projectGoal: string;
  paletteId: PaletteId;
  paletteColors: string[];
  templateId: TemplateId;
  logoName?: string;
  logoDataUrl?: string;
  extraNotes?: string;
  deviceType: DeviceType;
  status: RequestStatus;
  clientSessionId: string;
  ownerUid?: string;
  parentRequestId?: string;
  createdAtMs: number;
  updatedAtMs: number;
  syncedToCloud?: boolean;
}

export interface CommentRecord {
  id: string;
  authorName: string;
  projectTitle?: string;
  content: string;
  ownerUid?: string;
  createdAtMs: number;
}

export interface WizardDraft {
  clientName: string;
  clientEmail: string;
  whatsapp: string;
  projectName: string;
  projectGoal: string;
  paletteId: PaletteId;
  templateId: TemplateId;
  logoName: string;
  logoDataUrl: string;
  extraNotes: string;
  humanVerified: boolean;
}
