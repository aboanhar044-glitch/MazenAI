import React, { useRef, useState } from 'react';
import {
  AudioLines,
  ImagePlus,
  Loader2,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  OptionListModal,
  SceneTypesPickerModal,
  StudioSelectorRow,
  VideoStylePickerModal,
  VoicePickerModal,
  VoiceSelectorField,
} from '../components/OptionPickers';
import { StudioHeader, StudioRoute } from '../components/StudioHeader';
import { useVoicePreview } from '../hooks/useVoicePreview';
import { VideoPreviewPanel } from '../components/VideoPreviewPanel';
import {
  AUDIO_MODE_OPTIONS,
  DURATION_OPTIONS,
  SCENE_VIEWING_OPTIONS,
  STORE_DISPLAY_MODES,
  STORE_NEEDS_OPTIONS,
  VOICE_PROFILES,
} from '../data/presetsCatalog';
import {
  ProductionState,
  SceneEnvironmentId,
  StudioFormState,
  TemplateCategory,
} from '../data/studioModels';

type ActiveModal =
  | 'NONE'
  | 'DISPLAY_MODE'
  | 'VIDEO_STYLE'
  | 'STORE_NEED'
  | 'VOICE_PROFILE'
  | 'SCENE_TYPES';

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
  onNavigate: (route: StudioRoute) => void;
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
  onNavigate,
}) => {
  const [activeModal, setActiveModal] = useState<ActiveModal>('NONE');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewAnchorRef = useRef<HTMLDivElement | null>(null);
  const { previewState, togglePreview, stopPreview, clearError } = useVoicePreview();

  const isGenerating = productionState.status === 'processing';
  const isCollectionTemplate = formState.selectedTemplate.category === TemplateCategory.COLLECTION;
  const accent = formState.selectedTemplate.accentHex;

  const displayLabel =
    STORE_DISPLAY_MODES.find((m) => m.id === formState.displayModeId)?.label ??
    STORE_DISPLAY_MODES[0].label;

  const selectedVoice =
    VOICE_PROFILES.find((v) => v.id === formState.voiceId) ?? VOICE_PROFILES[0];

  const sceneTypesSummary =
    formState.selectedSceneTypes.length === 0
      ? 'تلقائي متنوع (مشاهد واقعية متناسقة مع التعليق)'
      : formState.selectedSceneTypes
          .map((id) => SCENE_VIEWING_OPTIONS.find((o) => o.id === id)?.label ?? id)
          .join(' · ');

  const handleGenerateClick = async () => {
    stopPreview();
    const started = await onGenerateVideo();
    if (started && window.innerWidth < 1024) {
      previewAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col">
      <StudioHeader
        activeRoute="studio"
        onNavigate={(route) => {
          stopPreview();
          onNavigate(route);
        }}
        selectedTemplateTitle={formState.selectedTemplate.title}
      />

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Active Template & Mode Summary Card */}
            <section
              className="rounded-2xl p-4 sm:p-5 border transition-colors"
              style={{
                backgroundColor: `${accent}14`,
                borderColor: `${accent}66`,
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs font-bold" style={{ color: accent }}>
                    {isCollectionTemplate
                      ? 'تصميم فيديو تذكير عام لعملاء المتجر بالسداد'
                      : 'التصميم التسويقي المختار'}
                  </div>
                  <h1 className="text-base sm:text-lg font-extrabold text-slate-50">
                    {formState.selectedTemplate.title}
                  </h1>
                  <p className="text-xs text-slate-300 leading-5">
                    {isCollectionTemplate
                      ? 'يولّد التطبيق تلقائياً صياغات راقية ومشاهد متنوعة خاصة بالمتجر بدون أسماء عملاء أو مبالغ محددة. كل الخيارات أدناه اختيارية.'
                      : formState.selectedTemplate.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      stopPreview();
                      onChangeTemplate();
                    }}
                    style={{ borderColor: `${accent}99`, color: accent }}
                    className="h-10 px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    تغيير التصميم
                  </button>
                </div>
              </div>
            </section>

            {/* Section 1: Store Identity (Optional) */}
            <section className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-slate-100">
                  <Store className="w-5 h-5 text-amber-400 shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold">
                    {isCollectionTemplate
                      ? 'هوية المتجر (اختياري)'
                      : 'بيانات المتجر (اختياري)'}
                  </h2>
                </div>
                <span className="text-xs text-slate-400">يمكنك تركها فارغة</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <StudioInput
                  label="اسم المتجر أو العلامة"
                  optional
                  value={formState.storeName}
                  onChange={(val) => onUpdateField('storeName', val)}
                  placeholder="مثال: متجر النخبة الحديثة"
                />

                <StudioInput
                  label={isCollectionTemplate ? 'رقم التواصل أو التحويل' : 'رقم التواصل أو الواتساب'}
                  optional
                  value={formState.phone}
                  onChange={(val) => onUpdateField('phone', val)}
                  placeholder="مثال: 777123456"
                />
              </div>

              <StudioInput
                label="العنوان أو الفرع"
                optional
                value={formState.address}
                onChange={(val) => onUpdateField('address', val)}
                placeholder="مثال: شارع حدة — الفرع الرئيسي"
              />

              <StudioSelectorRow
                label="تصميم إطارات المتجر على الفيديو"
                selectedText={displayLabel}
                onClick={() => setActiveModal('DISPLAY_MODE')}
              />
            </section>

            {/* Section 2: Product Info (Commercial only) + Optional Images / Logo */}
            <section className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-slate-100">
                  <ImagePlus className="w-5 h-5 text-amber-400 shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold">
                    {isCollectionTemplate
                      ? 'شعار المتجر أو صورة مرفقة (اختياري)'
                      : 'المنتج والصور (اختياري)'}
                  </h2>
                </div>
                <span className="text-xs text-slate-400">يُنشئ التطبيق بطاقات أنيقة تلقائياً</span>
              </div>

              {!isCollectionTemplate && (
                <>
                  <StudioInput
                    label="اسم أو نوع المنتج"
                    optional
                    value={formState.productName}
                    onChange={(val) => onUpdateField('productName', val)}
                    placeholder="مثال: سماعة لاسلكية بعزل ضوضاء"
                  />

                  <div>
                    <label className="flex items-center justify-between text-[13px] text-slate-300 mb-1.5">
                      <span>وصف ومميزات المنتج</span>
                      <span className="text-[11px] text-slate-500">اختياري</span>
                    </label>
                    <textarea
                      rows={3}
                      value={formState.productDetails}
                      onChange={(e) => onUpdateField('productDetails', e.target.value)}
                      placeholder="اذكر المميزات، الخامة، السعر أو العرض..."
                      className="w-full rounded-xl bg-[#070B14] border border-slate-800 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-sm text-slate-50 placeholder:text-slate-500 resize-y"
                    />
                  </div>
                </>
              )}

              <div>
                <p className="text-xs text-slate-400 mb-2.5 leading-5">
                  {isCollectionTemplate
                    ? 'يمكنك رفع شعار المتجر أو صورة خاصة ليتم دمجها في مشاهد الفيديو، أو تركه فارغاً ليقوم الاستوديو بتوليد بطاقات عرض متجددة باسم المتجر.'
                    : 'اختر صورة واحدة أو عدة صور للمنتج (حتى 8 صور)، أو اتركه فارغاً لتوليد عرض تعريفي متكامل.'}
                </p>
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
                  className="w-full h-11 rounded-xl border border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {formState.images.length === 0
                      ? isCollectionTemplate
                        ? 'إضافة شعار المتجر أو صور (اختياري)'
                        : 'اختيار صور المنتج من الجهاز (اختياري)'
                      : `إضافة صور أخرى (${formState.images.length}/8)`}
                  </span>
                </button>

                {formState.images.length > 0 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto pt-3 pb-1">
                    {formState.images.map((img) => {
                      const shownUrl =
                        formState.cutoutEnabled && img.cutoutPreviewUrl
                          ? img.cutoutPreviewUrl
                          : img.previewUrl;
                      return (
                        <div key={img.id} className="relative w-22 h-22 shrink-0">
                          <div
                            className="w-full h-full rounded-xl border border-slate-700/80 overflow-hidden flex items-center justify-center"
                            style={
                              formState.cutoutEnabled && img.cutoutPreviewUrl
                                ? {
                                    backgroundImage:
                                      'linear-gradient(45deg, #111827 25%, transparent 25%), linear-gradient(-45deg, #111827 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #111827 75%), linear-gradient(-45deg, transparent 75%, #111827 75%)',
                                    backgroundSize: '14px 14px',
                                    backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0px',
                                    backgroundColor: '#1E293B',
                                  }
                                : undefined
                            }
                          >
                            <img
                              src={shownUrl}
                              alt={img.name}
                              className={`w-full h-full ${
                                formState.cutoutEnabled && img.cutoutPreviewUrl
                                  ? 'object-contain p-1.5'
                                  : 'object-cover'
                              }`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveImage(img.id)}
                            aria-label="حذف الصورة"
                            className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/80 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {formState.images.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2.5">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Scissors className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-slate-100">
                            عزل الخلفية تلقائياً ودمج الصورة في المشهد
                          </div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={formState.cutoutEnabled}
                        onChange={(e) => onUpdateField('cutoutEnabled', e.target.checked)}
                        className="w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                      />
                    </label>

                    {formState.cutoutEnabled && (
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                          <span>دقة عزل الخلفية</span>
                          <span className="font-bold text-emerald-400 tabular-nums" dir="ltr">
                            {Math.round(formState.cutoutSensitivity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.15}
                          max={0.9}
                          step={0.05}
                          value={formState.cutoutSensitivity}
                          onChange={(e) =>
                            onUpdateField('cutoutSensitivity', parseFloat(e.target.value))
                          }
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Section 3: Creative Style, Scenes & Clean Audio Options */}
            <section className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-slate-100">
                  <SlidersHorizontal className="w-5 h-5 text-sky-400 shrink-0" />
                  <h2 className="text-sm sm:text-base font-bold">الأسلوب والمشاهد والصوت</h2>
                </div>
                <span className="text-xs text-slate-400">تخصيص اختياري</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <StudioSelectorRow
                  label="أنواع المشاهد والخلفيات"
                  selectedText={sceneTypesSummary}
                  onClick={() => setActiveModal('SCENE_TYPES')}
                />

                <StudioSelectorRow
                  label="أسلوب ونمط الفيديو"
                  selectedText={formState.videoStyle}
                  onClick={() => setActiveModal('VIDEO_STYLE')}
                />

                <StudioSelectorRow
                  label="الهدف الأساسي للفيديو"
                  selectedText={formState.storeNeed}
                  onClick={() => setActiveModal('STORE_NEED')}
                />
              </div>

              <VoiceSelectorField
                label="صوت المعلق العربي (8 أصوات رجالية + 8 نسائية)"
                selectedVoice={selectedVoice}
                previewState={previewState}
                onOpenPicker={() => {
                  clearError();
                  setActiveModal('VOICE_PROFILE');
                }}
                onTogglePreview={(id) => {
                  void togglePreview(id);
                }}
              />

              {/* Clean Audio & Ambience Control */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[13px] font-semibold text-slate-200 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    <span>نظام الصوت في الفيديو (بدون نغمات مزعجة)</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {AUDIO_MODE_OPTIONS.map((opt) => {
                    const selected = formState.audioMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateField('audioMode', opt.id)}
                        className={`p-3 rounded-xl border text-right transition-colors cursor-pointer flex items-start gap-2.5 ${
                          selected
                            ? 'bg-emerald-500/12 border-emerald-500 text-slate-50'
                            : 'bg-[#070B14] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {opt.id === 'silent' ? (
                            <VolumeX
                              className={`w-4 h-4 ${
                                selected ? 'text-emerald-400' : 'text-slate-500'
                              }`}
                            />
                          ) : (
                            <AudioLines
                              className={`w-4 h-4 ${
                                selected ? 'text-emerald-400' : 'text-slate-500'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold leading-snug">{opt.label}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 leading-4">
                            {opt.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Duration */}
              <div className="pt-1">
                <label className="block text-[13px] text-slate-300 mb-2">
                  مدة الفيديو التقريبية
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {DURATION_OPTIONS.map((sec) => {
                    const selected = formState.durationSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdateField('durationSeconds', sec)}
                        className={`h-10 rounded-xl text-xs font-bold border transition-colors tabular-nums cursor-pointer ${
                          selected
                            ? 'bg-amber-500 text-slate-950 border-amber-500'
                            : 'bg-[#070B14] text-slate-300 border-slate-800 hover:border-amber-500/45'
                        }`}
                      >
                        {sec} ثانية
                      </button>
                    );
                  })}
                </div>
              </div>

              <StudioInput
                label={
                  isCollectionTemplate
                    ? 'لمسة أو عبارة إضافية للرسالة'
                    : 'تفاصيل أو شروط إضافية'
                }
                optional
                value={formState.extraNotes}
                onChange={(val) => onUpdateField('extraNotes', val)}
                placeholder={
                  isCollectionTemplate
                    ? 'مثال: إمكانية التحويل البنكي أو الدفع عبر المحافظ الإلكترونية...'
                    : 'مثال: التوصيل مجاني داخل المدينة أو عرض لفترة محدودة...'
                }
              />
            </section>

            {/* Primary Generate CTA */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateClick}
              className={`w-full h-14 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2.5 shadow-lg transition-all ${
                isGenerating
                  ? 'bg-slate-700 cursor-not-allowed'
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
                  <span>
                    {isCollectionTemplate
                      ? 'إنتاج فيديو التذكير بالسداد الآن'
                      : 'إنتاج الفيديو التسويقي الآن'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Preview Column */}
          <div ref={previewAnchorRef} className="lg:col-span-5 lg:sticky lg:top-20">
            <VideoPreviewPanel
              productionState={productionState}
              actionFeedback={formState.actionFeedback}
              onCancelGeneration={onCancelGeneration}
              onRetryGeneration={() => {
                stopPreview();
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
        title="تصميم إطارات المتجر على الفيديو"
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
        title="الهدف الأساسي للفيديو"
        items={STORE_NEEDS_OPTIONS}
        itemLabel={(item) => item}
        isSelected={(item) => item === formState.storeNeed}
        onSelect={(item) => onUpdateField('storeNeed', item)}
        onClose={() => setActiveModal('NONE')}
      />

      <VoicePickerModal
        isOpen={activeModal === 'VOICE_PROFILE'}
        voices={VOICE_PROFILES}
        selectedVoiceId={formState.voiceId}
        previewState={previewState}
        onTogglePreview={(id) => {
          void togglePreview(id);
        }}
        onSelectVoice={(id) => onUpdateField('voiceId', id)}
        onClose={() => {
          stopPreview();
          clearError();
          setActiveModal('NONE');
        }}
      />

      <SceneTypesPickerModal
        isOpen={activeModal === 'SCENE_TYPES'}
        options={SCENE_VIEWING_OPTIONS}
        selectedIds={formState.selectedSceneTypes}
        onChangeSelected={(ids) =>
          onUpdateField('selectedSceneTypes', ids as SceneEnvironmentId[])
        }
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
  optional?: boolean;
}

const StudioInput: React.FC<StudioInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  optional = false,
}) => (
  <div className="w-full">
    <label className="flex items-center justify-between text-[13px] text-slate-300 mb-1.5">
      <span>{label}</span>
      {optional && <span className="text-[11px] text-slate-500">اختياري</span>}
    </label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full h-11 rounded-xl bg-[#070B14] border border-slate-800 focus:border-amber-500 focus:outline-none px-3.5 text-sm text-slate-50 placeholder:text-slate-500"
    />
  </div>
);
