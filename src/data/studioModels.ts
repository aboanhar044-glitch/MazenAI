export enum TemplateCategory {
  ALL = 'ALL',
  COLLECTION = 'COLLECTION',
  SALES = 'SALES',
  LAUNCH = 'LAUNCH',
  VIRAL = 'VIRAL',
}

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  [TemplateCategory.ALL]: 'الكل',
  [TemplateCategory.COLLECTION]: 'التذكير بالسداد',
  [TemplateCategory.SALES]: 'مبيعات وعروض',
  [TemplateCategory.LAUNCH]: 'إطلاق وتميز',
  [TemplateCategory.VIRAL]: 'محتوى سريع وثقة',
};

export type SceneEnvironmentId =
  | 'luxury_marble'
  | 'wooden_lifestyle'
  | 'neon_tech'
  | 'nature_sunlight'
  | 'silk_pedestal'
  | 'kitchen_cafe'
  | 'outdoor_urban'
  | 'unboxing_closeup'
  | 'executive_desk'
  | 'financial_minimal';

export type SceneCameraAngle =
  | 'hero_center'
  | 'angle_left'
  | 'angle_right'
  | 'macro_zoom'
  | 'floating_showcase'
  | 'pedestal_rise';

export type SceneLightingMood =
  | 'warm_gold'
  | 'cool_studio'
  | 'sunset_amber'
  | 'neon_cyber'
  | 'soft_daylight';

export type VideoAudioMode =
  | 'voice_only'
  | 'voice_soft_pad'
  | 'voice_soft_chime'
  | 'silent';

export interface SceneViewingOption {
  id: SceneEnvironmentId;
  label: string;
  description: string;
  accentHex: string;
}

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
  cutoutPreviewUrl?: string;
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
  audioMode: VideoAudioMode;
  durationSeconds: number;
  extraNotes: string;
  selectedTemplate: MarketingTemplate;
  cutoutEnabled: boolean;
  cutoutSensitivity: number;
  selectedSceneTypes: SceneEnvironmentId[];
}

export interface MarketingScene {
  caption: string;
  subBadge: string;
  aiMotionPrompt: string;
  sceneType?: SceneEnvironmentId;
  cameraAngle?: SceneCameraAngle;
  lightingMood?: SceneLightingMood;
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
  cutoutEnabled: boolean;
  cutoutSensitivity: number;
  selectedSceneTypes: SceneEnvironmentId[];
  videoStyle: string;
  storeNeed: string;
  voiceId: string;
  audioMode: VideoAudioMode;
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
