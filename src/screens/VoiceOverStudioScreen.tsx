import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AudioWaveform,
  Download,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { VoicePickerModal, VoiceSelectorField } from '../components/OptionPickers';
import { StudioHeader, StudioRoute } from '../components/StudioHeader';
import { VOICE_PROFILES } from '../data/presetsCatalog';
import { StudioFormState, VoiceOverState } from '../data/studioModels';
import { useVoicePreview } from '../hooks/useVoicePreview';

interface VoiceOverStudioScreenProps {
  formState: StudioFormState;
  voiceOverState: VoiceOverState;
  onUpdateField: <K extends keyof StudioFormState>(key: K, value: StudioFormState[K]) => void;
  onRefreshCopyFromTemplate: () => void;
  onGenerateAiCopy: () => void;
  onGenerateAudioFile: () => void;
  onSaveAudioToDevice: () => void;
  onShareAudio: () => void;
  onNavigateBack: () => void;
  onChangeTemplate: () => void;
  onNavigate: (route: StudioRoute) => void;
}

function formatAudioTime(seconds: number): string {
  const totalSec = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const VoiceOverStudioScreen: React.FC<VoiceOverStudioScreenProps> = ({
  formState,
  voiceOverState,
  onUpdateField,
  onRefreshCopyFromTemplate,
  onGenerateAiCopy,
  onGenerateAudioFile,
  onSaveAudioToDevice,
  onShareAudio,
  onChangeTemplate,
  onNavigate,
}) => {
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const { previewState, togglePreview, stopPreview, clearError } = useVoicePreview();

  const accent = formState.selectedTemplate.accentHex;
  const selectedVoice =
    VOICE_PROFILES.find((v) => v.id === formState.voiceId) ?? VOICE_PROFILES[0];

  const isGenerating = voiceOverState.status === 'generating';

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col">
      <StudioHeader
        activeRoute="voiceover"
        onNavigate={(route) => {
          stopPreview();
          onNavigate(route);
        }}
        selectedTemplateTitle={formState.selectedTemplate.title}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Editor & Controls (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Selected Template Bar */}
            <section
              className="rounded-2xl p-4 sm:p-5 border flex items-center justify-between gap-3"
              style={{
                backgroundColor: `${accent}14`,
                borderColor: `${accent}66`,
              }}
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-xs font-bold" style={{ color: accent }}>
                  التصميم المختار للتعليق الصوتي
                </div>
                <h1 className="text-base font-extrabold text-slate-50 truncate">
                  {formState.selectedTemplate.title}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  onChangeTemplate();
                }}
                style={{ borderColor: `${accent}99`, color: accent }}
                className="h-10 px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 hover:bg-white/5 transition-colors cursor-pointer"
              >
                تغيير التصميم
              </button>
            </section>

            {/* Copy Editor */}
            <section className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-slate-100">
                  <Mic className="w-5 h-5 text-amber-400" />
                  <h2 className="text-sm sm:text-base font-bold">نص التعليق الصوتي</h2>
                </div>
                <span className="text-xs text-slate-400">قابل للتعديل بحرية</span>
              </div>

              <textarea
                rows={5}
                value={formState.voiceoverCopy}
                onChange={(e) => {
                  onUpdateField('voiceoverCopy', e.target.value);
                  onUpdateField('audioActionFeedback', null);
                }}
                placeholder="اكتب أو عدّل نص التعليق الصوتي أو اضغط لتوليد صياغة جديدة..."
                className="w-full rounded-xl bg-[#070B14] border border-slate-800 focus:border-amber-500 focus:outline-none px-4 py-3 text-sm sm:text-[15px] leading-7 text-slate-50 placeholder:text-slate-500 resize-y"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={formState.isAiCopyGenerating}
                  onClick={onGenerateAiCopy}
                  className="flex-1 min-w-[200px] h-11 rounded-xl border border-sky-400/50 bg-sky-400/10 hover:bg-sky-400/18 text-sky-300 disabled:opacity-60 font-bold text-xs px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {formState.isAiCopyGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري توليد النص...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>صياغة ذكية جديدة متجددة</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onRefreshCopyFromTemplate}
                  className="h-11 rounded-xl px-4 border border-slate-800 bg-[#070B14] text-slate-300 hover:text-white hover:border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>تنويع من القالب</span>
                </button>
              </div>
            </section>

            {/* Voice Profile & Prosody */}
            <section className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800/80 text-slate-100">
                <AudioWaveform className="w-5 h-5 text-sky-400" />
                <h2 className="text-sm sm:text-base font-bold">إعدادات المعلق والصوت</h2>
              </div>

              <VoiceSelectorField
                label="صوت المعلق العربي (8 أصوات رجالية + 8 نسائية)"
                selectedVoice={selectedVoice}
                previewState={previewState}
                onOpenPicker={() => {
                  clearError();
                  setShowVoicePicker(true);
                }}
                onTogglePreview={(id) => {
                  void togglePreview(id);
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300">سرعة الإلقاء</span>
                    <span className="font-bold text-amber-400 tabular-nums" dir="ltr">
                      {formState.voiceSpeechRate.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.01}
                    value={formState.voiceSpeechRate}
                    onChange={(e) => onUpdateField('voiceSpeechRate', parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300">نبرة الصوت</span>
                    <span className="font-bold text-sky-400 tabular-nums" dir="ltr">
                      {formState.voicePitch.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.25}
                    step={0.01}
                    value={formState.voicePitch}
                    onChange={(e) => onUpdateField('voicePitch', parseFloat(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 cursor-pointer pt-3 border-t border-slate-800/80">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-slate-100">
                    إضافة خلفية موسيقية هادئة جداً (اختياري)
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    يُوصى بإبقائه مطفأً للحصول على صوت بشري صافٍ تماماً بدون أي نغمات
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={formState.includeVoiceoverSfx}
                  onChange={(e) => onUpdateField('includeVoiceoverSfx', e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0"
                />
              </label>
            </section>

            {/* Generate Audio CTA */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => {
                stopPreview();
                onGenerateAudioFile();
              }}
              className={`w-full h-14 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2.5 transition-all ${
                isGenerating
                  ? 'bg-slate-700 cursor-not-allowed'
                  : 'bg-gradient-to-l from-[#E11D48] to-[#F59E0B] hover:brightness-110 cursor-pointer shadow-lg'
              }`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{voiceOverState.stage}</span>
                </>
              ) : (
                <>
                  <AudioWaveform className="w-5 h-5" />
                  <span>توليد ملف التعليق الصوتي (WAV)</span>
                </>
              )}
            </button>
          </div>

          {/* Right/Left Output Column (5 cols) */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            {voiceOverState.status === 'error' && (
              <div className="rounded-xl bg-rose-500/12 border border-rose-500/50 p-4 flex items-center gap-2.5 text-[13px] text-slate-100">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <span>{voiceOverState.message}</span>
              </div>
            )}

            {formState.audioActionFeedback && (
              <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/40 p-4 text-[13px] text-slate-100">
                {formState.audioActionFeedback}
              </div>
            )}

            {voiceOverState.status === 'ready' ? (
              <GeneratedAudioPlayerCard
                ready={voiceOverState}
                onSaveToDevice={onSaveAudioToDevice}
                onShareAudio={onShareAudio}
              />
            ) : (
              <div className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mx-auto">
                  <Mic className="w-6 h-6 text-amber-400" />
                </div>
                <h3 className="text-sm font-bold text-slate-100">معاينة الملف الصوتي</h3>
                <p className="text-xs text-slate-400 leading-6">
                  بعد مراجعة النص واختيار المعلق والضغط على "توليد ملف التعليق الصوتي"، سيظهر مشغّل
                  الصوت وأزرار الحفظ والمشاركة هنا مباشرة.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <VoicePickerModal
        isOpen={showVoicePicker}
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
          setShowVoicePicker(false);
        }}
      />
    </div>
  );
};

interface GeneratedAudioPlayerCardProps {
  ready: Extract<VoiceOverState, { status: 'ready' }>;
  onSaveToDevice: () => void;
  onShareAudio: () => void;
}

const GeneratedAudioPlayerCard: React.FC<GeneratedAudioPlayerCardProps> = ({
  ready,
  onSaveToDevice,
  onShareAudio,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [durationSec, setDurationSec] = useState(Math.max(1, ready.durationSeconds));
  const [currentSec, setCurrentSec] = useState(0);

  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentSec(0);
    setDurationSec(Math.max(1, ready.durationSeconds));
  }, [ready.audioUrl, ready.durationSeconds]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  return (
    <section className="rounded-2xl bg-[#0B1220] border border-emerald-500/45 p-5 space-y-4">
      <audio
        ref={audioRef}
        src={ready.audioUrl}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDurationSec(d);
        }}
        onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentSec(0);
        }}
      />

      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <h3 className="text-sm font-bold text-emerald-400">
          الملف الصوتي جاهز ({ready.fileExtension.toUpperCase()})
        </h3>
        <span className="text-xs text-slate-400 tabular-nums">
          {formatAudioTime(durationSec)}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل الصوت'}
          className="w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>

        <div className="flex-1 min-w-0">
          <input
            type="range"
            min={0}
            max={durationSec}
            step={0.1}
            value={Math.min(currentSec, durationSec)}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              setCurrentSec(val);
              if (audioRef.current) audioRef.current.currentTime = val;
            }}
            className="w-full accent-emerald-500 cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums mt-0.5">
            <span>{formatAudioTime(currentSec)}</span>
            <span>{formatAudioTime(durationSec)}</span>
          </div>
        </div>
      </div>

      <div className="text-xs text-slate-400 leading-5">
        {ready.templateTitle} · {ready.voiceLabel}
      </div>

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onSaveToDevice}
          className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>حفظ الملف الصوتي في الجهاز</span>
        </button>

        <button
          type="button"
          onClick={onShareAudio}
          className="w-full h-11 rounded-xl border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>مشاركة الملف الصوتي</span>
        </button>
      </div>
    </section>
  );
};
