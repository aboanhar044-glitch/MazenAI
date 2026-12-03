export enum TemplateCategory {
  ALL = 'ALL',
  SALES = 'SALES',
  LAUNCH = 'LAUNCH',
  VIRAL = 'VIRAL',
}

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  [TemplateCategory.ALL]: 'الكل',
  [TemplateCategory.SALES]: 'مبيعات وعروض',
  [TemplateCategory.LAUNCH]: 'إطلاق وتميز',
  [TemplateCategory.VIRAL]: 'محتوى سريع وثقة',
};

export interface MarketingTemplate {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  category: TemplateCategory;
  recommendedDuration: number;
  defaultVideoStyle: string;
  defaultStoreNeed: string;
  promptDirective: string;
  defaultVoiceoverCopy: string;
  accentHex: string;
  iconKey: string;
}

export interface ProductImageItem {
  id: string;
  name: string;
  previewUrl: string;
  dataUrl: string;
}

export interface MarketingRequest {
  storeName: string;
  phone: string;
  address: string;
  displayModeId: string;
  productName: string;
  productDetails: string;
  images: ProductImageItem[];
  videoStyle: string;
  storeNeed: string;
  voiceId: string;
  durationSeconds: number;
  extraNotes: string;
  selectedTemplate: MarketingTemplate;
}

export interface MarketingScene {
  caption: string;
  subBadge: string;
  aiMotionPrompt: string;
}

export interface MarketingScript {
  fullVoiceover: string;
  scenes: MarketingScene[];
}

export type ProductionState =
  | { status: 'idle' }
  | {
      status: 'processing';
      progress: number;
      stage: string;
      elapsedSeconds: number;
    }
  | {
      status: 'completed';
      videoUrl: string;
      videoBlob: Blob;
      fileExtension: string;
      mimeType: string;
      durationSeconds: number;
      voiceoverScript: string;
      visualAnalysis: string;
      layoutMode: number;
      scenesCount: number;
    }
  | {
      status: 'error';
      message: string;
      elapsedSeconds: number;
    };

export type VoiceOverState =
  | { status: 'idle' }
  | { status: 'generating'; stage: string }
  | {
      status: 'ready';
      audioUrl: string;
      audioBlob: Blob;
      fileExtension: string;
      durationSeconds: number;
      usedTtsEngine: boolean;
      voiceLabel: string;
      templateTitle: string;
      includeSfx: boolean;
      copyUsed: string;
    }
  | { status: 'error'; message: string };

export interface StudioFormState {
  selectedTemplate: MarketingTemplate;
  storeName: string;
  phone: string;
  address: string;
  displayModeId: string;
  productName: string;
  productDetails: string;
  images: ProductImageItem[];
  videoStyle: string;
  storeNeed: string;
  voiceId: string;
  durationSeconds: number;
  extraNotes: string;
  voiceoverCopy: string;
  voiceSpeechRate: number;
  voicePitch: number;
  includeVoiceoverSfx: boolean;
  isAiCopyGenerating: boolean;
  isSavingAudioToDevice: boolean;
  audioActionFeedback: string | null;
  validationError: string | null;
  actionFeedback: string | null;
  isSavingToGallery: boolean;
}
