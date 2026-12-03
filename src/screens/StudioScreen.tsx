import React, { useRef, useState } from 'react';
import {
  Clapperboard,
  ImagePlus,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import {
  OptionListModal,
  StudioSelectorRow,
  VideoStylePickerModal,
} from '../components/OptionPickers';
import { VideoPreviewPanel } from '../components/VideoPreviewPanel';
import {
  DURATION_OPTIONS,
  STORE_DISPLAY_MODES,
  STORE_NEEDS_OPTIONS,
  VOICE_PROFILES,
} from '../data/presetsCatalog';
import { ProductionState, StudioFormState } from '../data/studioModels';

type ActiveModal = 'NONE' | 'DISPLAY_MODE' | 'VIDEO_STYLE' | 'STORE_NEED' | 'VOICE_PROFILE';

interface StudioScreenProps {
  formState: StudioFormState;
  productionState: ProductionState;
  allStyles: string[];
  onUpdateField: <K extends keyof StudioFormState>(key: K, value: StudioFormState[K]) => void;
  onAddImages: (files: FileList | File[]) => void;
  onRemoveImage: (id: string) => void;
  onGenerateVideo: () => Promise<boolean>;
  onCancelGeneration: () => void;
  onSaveVideoToDevice: () => void;
  onShareVideo: () => void;
  onChangeTemplate: () => void;
  onOpenVoiceOverStudio: () => void;
}

export const StudioScreen: React.FC<StudioScreenProps> = ({
  formState,
  productionState,
  allStyles,
  onUpdateField,
  onAddImages,
  onRemoveImage,
  onGenerateVideo,
  onCancelGeneration,
  onSaveVideoToDevice,
  onShareVideo,
  onChangeTemplate,
  onOpenVoiceOverStudio,
}) => {
  const [activeModal, setActiveModal] = useState<ActiveModal>('NONE');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewAnchorRef = useRef<HTMLDivElement | null>(null);

  const isGenerating = productionState.status === 'processing';
  const accent = formState.selectedTemplate.accentHex;

  const displayLabel =
    STORE_DISPLAY_MODES.find((m) => m.id === formState.displayModeId)?.label ??
    STORE_DISPLAY_MODES[0].label;

  const voiceLabel =
    VOICE_PROFILES.find((v) => v.id === formState.voiceId)?.label ?? VOICE_PROFILES[0].label;

  const handleGenerateClick = async () => {
    const started = await onGenerateVideo();
    if (started && window.innerWidth < 1024) {
      previewAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col">
      {/* Top Header */}
      <header className="relative border-b border-[rgba(148,163,184,0.18)] bg-[#020617]/90 overflow-hidden">
        <img
          src="/images/img_studio_hero.jpg"
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 w-full h-full object-cover opacity-16 pointer-events-none"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2 mb-0.5">
            <Clapperboard className="w-[22px] h-[22px] text-[#F59E0B] shrink-0" />
            <h1 className="text-base font-extrabold text-[#FBBF24]">
              استوديو التسويق الذكي للفيديو (9:16 MP4)
            </h1>
          </div>
          <p className="text-[11px] text-[#94A3B8]">
            تصميم فوري على المتصفح • صوت بشري • مؤثرات • أنماط متجددة لبيانات المتجر
          </p>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Form Column (7 cols on lg+) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Active Template Banner */}
            <div
              className="rounded-[18px] p-3.5 space-y-2.5 border"
              style={{
                backgroundColor: `${accent}1F`,
                borderColor: `${accent}8C`,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold" style={{ color: accent }}>
                    القالب المختار:
                  </div>
                  <div className="text-sm font-bold text-[#F8FAFC]">
                    {formState.selectedTemplate.title}
                  </div>
                  <p className="text-[11px] text-[#CBD5E1] line-clamp-2">
                    {formState.selectedTemplate.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onChangeTemplate}
                  style={{ borderColor: accent, color: accent }}
                  className="px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  تغيير القالب
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenVoiceOverStudio}
                className="w-full py-2.5 px-4 rounded-xl border border-[#38BDF8]/70 text-[#38BDF8] hover:bg-[#38BDF8]/10 text-xs font-bold transition-colors cursor-pointer"
              >
                استوديو التعليق الصوتي (WAV)
              </button>
            </div>

            {/* Section 1: Store Details */}
            <section className="rounded-[20px] bg-[#0F172A]/88 border border-[rgba(148,163,184,0.18)] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#FB7185]">
                <Store className="w-5 h-5 shrink-0" />
                <h2 className="text-sm font-bold">
                  أولاً: بيانات المتجر (تُنطق بالصوت وتُظهر بتصاميم متغيرة)
                </h2>
              </div>

              <StudioInput
                label="اسم المتجر أو الشركة *"
                value={formState.storeName}
                onChange={(val) => onUpdateField('storeName', val)}
                placeholder="مثال: متجر النخبة الحديثة"
              />

              <StudioInput
                label="أرقام التواصل / الواتساب *"
                value={formState.phone}
                onChange={(val) => onUpdateField('phone', val)}
                placeholder="مثال: 777123456 - 733987654"
              />

              <StudioInput
                label="عنوان المتجر أو الفروع *"
                value={formState.address}
                onChange={(val) => onUpdateField('address', val)}
                placeholder="مثال: صنعاء — شارع حدة جوار جولة المصباحي"
              />

              <StudioSelectorRow
                label="طريقة عرض بيانات المتجر على الفيديو"
                selectedText={displayLabel}
                onClick={() => setActiveModal('DISPLAY_MODE')}
              />
            </section>

            {/* Section 2: Product & Images */}
            <section className="rounded-[20px] bg-[#0F172A]/88 border border-[rgba(148,163,184,0.18)] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#FBBF24]">
                <ImagePlus className="w-5 h-5 shrink-0" />
                <h2 className="text-sm font-bold">ثانياً: المنتج والصور من جهازك</h2>
              </div>

              <StudioInput
                label="نوع / اسم المنتج المطلوب تسويقه *"
                value={formState.productName}
                onChange={(val) => onUpdateField('productName', val)}
                placeholder="مثال: سماعة لاسلكية بعزل ضوضاء"
              />

              <div>
                <label className="block text-[13px] text-[#CBD5E1] mb-1.5">
                  وصف ومميزات المنتج *
                </label>
                <textarea
                  rows={3}
                  value={formState.productDetails}
                  onChange={(e) => onUpdateField('productDetails', e.target.value)}
                  placeholder="اذكر المميزات، الخامة، السعر أو العرض، والضمان..."
                  className="w-full rounded-[14px] bg-[#0F172A] border border-[rgba(148,163,184,0.18)] focus:border-[#F59E0B] focus:outline-none px-3.5 py-3 text-[15px] text-[#F8FAFC] placeholder:text-[#94A3B8] resize-y"
                />
              </div>

              <div>
                <label className="block text-[13px] text-[#CBD5E1] mb-2">
                  اختيار صورة أو عدة صور للمنتج *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) {
                      onAddImages(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-[48px] rounded-[14px] bg-[#F59E0B] hover:bg-[#D97706] text-[#070B14] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-5 h-5" />
                  <span>
                    {formState.images.length === 0
                      ? 'اختر صور المنتج من الجهاز'
                      : `إضافة صور أخرى (${formState.images.length}/8)`}
                  </span>
                </button>

                {formState.images.length > 0 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto pt-3 pb-1">
                    {formState.images.map((img) => (
                      <div key={img.id} className="relative w-[84px] h-[84px] shrink-0">
                        <img
                          src={img.previewUrl}
                          alt={img.name}
                          className="w-full h-full object-cover rounded-xl border border-[rgba(148,163,184,0.22)]"
                        />
                        <button
                          type="button"
                          onClick={() => onRemoveImage(img.id)}
                          aria-label="حذف الصورة"
                          className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Section 3: Video Options & Store Needs */}
            <section className="rounded-[20px] bg-[#0F172A]/88 border border-[rgba(148,163,184,0.18)] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#38BDF8]">
                <SlidersHorizontal className="w-5 h-5 shrink-0" />
                <h2 className="text-sm font-bold">
                  ثالثاً: خيارات الفيديو واحتياجات صاحب المتجر
                </h2>
              </div>

              <StudioSelectorRow
                label="اختر شكل ونمط الفيديو (240 خيار متنوع)"
                selectedText={formState.videoStyle}
                onClick={() => setActiveModal('VIDEO_STYLE')}
              />

              <StudioSelectorRow
                label="ما هو الاحتياج الأساسي الذي يريده صاحب المتجر في الفيديو؟"
                selectedText={formState.storeNeed}
                onClick={() => setActiveModal('STORE_NEED')}
              />

              <StudioSelectorRow
                label="صوت المعلق والحوار البشري"
                selectedText={voiceLabel}
                onClick={() => setActiveModal('VOICE_PROFILE')}
              />

              <div>
                <label className="block text-[13px] text-[#CBD5E1] mb-2">
                  مدة الفيديو (حتى 60 ثانية)
                </label>
                <div className="flex flex-wrap gap-2">
                  {DURATION_OPTIONS.map((sec) => {
                    const selected = formState.durationSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdateField('durationSeconds', sec)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors tabular-nums cursor-pointer ${
                          selected
                            ? 'bg-[#F59E0B] text-[#070B14] border-[#F59E0B]'
                            : 'bg-[#070B14] text-[#CBD5E1] border-[rgba(148,163,184,0.2)] hover:border-[#F59E0B]/50'
                        }`}
                      >
                        {sec} ثانية
                      </button>
                    );
                  })}
                </div>
              </div>

              <StudioInput
                label="تفاصيل أو شروط إضافية يريدها صاحب المتجر"
                value={formState.extraNotes}
                onChange={(val) => onUpdateField('extraNotes', val)}
                placeholder="مثال: التركيز على التوصيل السريع أو عرض نهاية الأسبوع..."
              />
            </section>

            {/* Validation Error */}
            {formState.validationError && (
              <div className="rounded-[14px] bg-[#E11D48]/16 border border-[#E11D48] p-3.5 text-[13px] font-bold text-[#FB7185]">
                {formState.validationError}
              </div>
            )}

            {/* Primary Gradient Generate CTA */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateClick}
              className={`w-full h-[58px] rounded-[18px] font-bold text-sm text-white flex items-center justify-center gap-2.5 shadow-lg transition-all ${
                isGenerating
                  ? 'bg-gradient-to-l from-[#334155] to-[#475569] cursor-not-allowed'
                  : 'bg-gradient-to-l from-[#E11D48] to-[#F59E0B] hover:brightness-110 cursor-pointer'
              }`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>جاري إنتاج الفيديو...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>إنتاج الفيديو التسويقي الكامل (MP4 / WebM)</span>
                </>
              )}
            </button>
          </div>

          {/* Preview Column (5 cols on lg+, sticky) */}
          <div ref={previewAnchorRef} className="lg:col-span-5 lg:sticky lg:top-4">
            <VideoPreviewPanel
              productionState={productionState}
              actionFeedback={formState.actionFeedback}
              onCancelGeneration={onCancelGeneration}
              onRetryGeneration={() => {
                void onGenerateVideo();
              }}
              onSaveToDevice={onSaveVideoToDevice}
              onShareVideo={onShareVideo}
            />
          </div>
        </div>
      </main>

      {/* Option Modals */}
      <OptionListModal
        isOpen={activeModal === 'DISPLAY_MODE'}
        title="طريقة عرض بيانات المتجر على الفيديو"
        items={STORE_DISPLAY_MODES}
        itemLabel={(m) => m.label}
        isSelected={(m) => m.id === formState.displayModeId}
        onSelect={(m) => onUpdateField('displayModeId', m.id)}
        onClose={() => setActiveModal('NONE')}
      />

      <VideoStylePickerModal
        isOpen={activeModal === 'VIDEO_STYLE'}
        allStyles={allStyles}
        selectedStyle={formState.videoStyle}
        onSelectStyle={(style) => onUpdateField('videoStyle', style)}
        onClose={() => setActiveModal('NONE')}
      />

      <OptionListModal
        isOpen={activeModal === 'STORE_NEED'}
        title="ما هو الاحتياج الأساسي الذي يريده صاحب المتجر في الفيديو؟"
        items={STORE_NEEDS_OPTIONS}
        itemLabel={(item) => item}
        isSelected={(item) => item === formState.storeNeed}
        onSelect={(item) => onUpdateField('storeNeed', item)}
        onClose={() => setActiveModal('NONE')}
      />

      <OptionListModal
        isOpen={activeModal === 'VOICE_PROFILE'}
        title="صوت المعلق والحوار البشري"
        items={VOICE_PROFILES}
        itemLabel={(v) => v.label}
        isSelected={(v) => v.id === formState.voiceId}
        onSelect={(v) => onUpdateField('voiceId', v.id)}
        onClose={() => setActiveModal('NONE')}
      />
    </div>
  );
};

interface StudioInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

const StudioInput: React.FC<StudioInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
}) => (
  <div className="w-full">
    <label className="block text-[13px] text-[#CBD5E1] mb-1.5">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-[14px] bg-[#0F172A] border border-[rgba(148,163,184,0.18)] focus:border-[#F59E0B] focus:outline-none px-3.5 py-3 text-[15px] text-[#F8FAFC] placeholder:text-[#94A3B8]"
    />
  </div>
);
