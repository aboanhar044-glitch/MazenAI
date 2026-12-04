import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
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
import { OptionListModal, StudioSelectorRow } from '../components/OptionPickers';
import { VOICE_PROFILES } from '../data/presetsCatalog';
import { StudioFormState, VoiceOverState } from '../data/studioModels';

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
  onNavigateBack,
  onChangeTemplate,
}) => {
  const [showVoicePicker, setShowVoicePicker] = useState(false);

  const accent = formState.selectedTemplate.accentHex;
  const voiceLabel =
    VOICE_PROFILES.find((v) => v.id === formState.voiceId)?.label ?? VOICE_PROFILES[0].label;

  const isGenerating = voiceOverState.status === 'generating';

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
          className="absolute inset-0 w-full h-full object-cover opacity-18 pointer-events-none"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-3 sm:px-6 py-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onNavigateBack}
            aria-label="رجوع"
            className="w-10 h-10 rounded-xl hover:bg-white/10 text-[#FBBF24] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-extrabold text-[#FBBF24]">
              استوديو التعليق الصوتي الذكي
            </h1>
            <p className="text-[11px] text-[#94A3B8]">
              توليد ملف صوتي احترافي انطلاقاً من نص القالب التسويقي المختار
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
        {/* Selected Template Banner */}
        <div
          className="rounded-[18px] px-4 py-3 border flex items-center justify-between gap-3"
          style={{
            backgroundColor: `${accent}1F`,
            borderColor: `${accent}8C`,
          }}
        >
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold" style={{ color: accent }}>
              القالب المختار:
            </div>
            <div className="text-sm font-bold text-[#F8FAFC] truncate">
              {formState.selectedTemplate.title}
            </div>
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

        {/* Template Copy Editor Card */}
        <section className="rounded-[20px] bg-[#0F172A]/90 border border-[rgba(148,163,184,0.18)] p-4 space-y-3">
          <div className="flex items-center gap-2 text-[#FBBF24]">
            <Mic className="w-5 h-5 text-[#F59E0B]" />
            <h2 className="text-sm font-bold">نص القالب التسويقي للتعليق الصوتي</h2>
          </div>

          <textarea
            rows={5}
            value={formState.voiceoverCopy}
            onChange={(e) => {
              onUpdateField('voiceoverCopy', e.target.value);
              onUpdateField('audioActionFeedback', null);
            }}
            placeholder="اكتب أو عدّل نص التعليق الصوتي المستند إلى القالب..."
            className="w-full rounded-[14px] bg-[#070B14] border border-[rgba(148,163,184,0.2)] focus:border-[#F59E0B] focus:outline-none px-3.5 py-3 text-[15px] text-[#F8FAFC] placeholder:text-[#94A3B8] resize-y"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={formState.isAiCopyGenerating}
              onClick={onGenerateAiCopy}
              className="flex-1 min-w-[200px] h-11 rounded-xl border border-[#38BDF8]/70 text-[#38BDF8] hover:bg-[#38BDF8]/10 disabled:opacity-60 font-bold text-xs px-3.5 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {formState.isAiCopyGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التوليد...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>توليد نص بالقالب عبر Gemini</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRefreshCopyFromTemplate}
              className="h-11 rounded-xl px-3 text-[#CBD5E1] hover:text-white hover:bg-white/5 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>صياغة جديدة من القالب</span>
            </button>
          </div>
        </section>

        {/* Voice Profile & Prosody Controls Card */}
        <section className="rounded-[20px] bg-[#0F172A]/90 border border-[rgba(148,163,184,0.18)] p-4 space-y-4">
          <div className="flex items-center gap-2 text-[#38BDF8]">
            <AudioWaveform className="w-5 h-5" />
            <h2 className="text-sm font-bold">إعدادات المعلق ومحرك النطق الذكي</h2>
          </div>

          <StudioSelectorRow
            label="صوت المعلق والحوار البشري"
            selectedText={voiceLabel}
            onClick={() => setShowVoicePicker(true)}
          />

          <div>
            <div className="flex items-center justify-between text-[13px] mb-1.5">
              <span className="text-[#CBD5E1]">سرعة الإلقاء</span>
              <span className="font-bold text-[#FBBF24] tabular-nums" dir="ltr">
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
              className="w-full accent-[#F59E0B] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[13px] mb-1.5">
              <span className="text-[#CBD5E1]">حدة ونبرة الصوت</span>
              <span className="font-bold text-[#38BDF8] tabular-nums" dir="ltr">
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
              className="w-full accent-[#38BDF8] cursor-pointer"
            />
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer pt-1">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-[#F8FAFC]">
                دمج خلفية إيقاعية ومؤثرات استوديو
              </div>
              <div className="text-[11px] text-[#94A3B8]">
                إضافة نبض إعلاني خفيف ومؤثرات انتقال خلف الصوت
              </div>
            </div>
            <input
              type="checkbox"
              checked={formState.includeVoiceoverSfx}
              onChange={(e) => onUpdateField('includeVoiceoverSfx', e.target.checked)}
              className="w-5 h-5 accent-[#F59E0B] rounded cursor-pointer shrink-0"
            />
          </label>
        </section>

        {/* Generate Audio CTA */}
        <button
          type="button"
          disabled={isGenerating}
          onClick={onGenerateAudioFile}
          className={`w-full h-[56px] rounded-[18px] font-bold text-sm text-white flex items-center justify-center gap-2.5 transition-all ${
            isGenerating
              ? 'bg-gradient-to-l from-[#334155] to-[#475569] cursor-not-allowed'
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
              <span>توليد ملف التعليق الصوتي</span>
            </>
          )}
        </button>

        {/* Error Banner */}
        {voiceOverState.status === 'error' && (
          <div className="rounded-[14px] bg-[#E11D48]/14 border border-[#E11D48] p-3.5 flex items-center gap-2.5 text-[13px] text-[#F8FAFC]">
            <AlertCircle className="w-5 h-5 text-[#FB7185] shrink-0" />
            <span>{voiceOverState.message}</span>
          </div>
        )}

        {/* Action Feedback Banner */}
        {formState.audioActionFeedback && (
          <div className="rounded-[14px] bg-[#10B981]/14 border border-[#10B981]/45 p-3.5 text-[13px] text-[#F8FAFC]">
            {formState.audioActionFeedback}
          </div>
        )}

        {/* Ready Audio Player Card */}
        {voiceOverState.status === 'ready' && (
          <GeneratedAudioPlayerCard
            ready={voiceOverState}
            onSaveToDevice={onSaveAudioToDevice}
            onShareAudio={onShareAudio}
          />
        )}
      </main>

      <OptionListModal
        isOpen={showVoicePicker}
        title="صوت المعلق والحوار البشري"
        items={VOICE_PROFILES}
        itemLabel={(v) => v.label}
        isSelected={(v) => v.id === formState.voiceId}
        onSelect={(v) => onUpdateField('voiceId', v.id)}
        onClose={() => setShowVoicePicker(false)}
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
    <section className="rounded-[20px] bg-[#0F172A]/95 border border-[#10B981]/55 p-4 space-y-3">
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

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-bold text-[#10B981]">
          الملف الصوتي الجاهز ({ready.fileExtension.toUpperCase()})
        </h3>
        <span
          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
            ready.usedTtsEngine
              ? 'bg-[#10B981]/16 text-[#10B981]'
              : 'bg-[#F59E0B]/16 text-[#FBBF24]'
          }`}
        >
          {ready.usedTtsEngine ? 'محرك النطق العربي (Gemini TTS)' : 'خلفية صوتية بديلة'}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل الصوت'}
          className="w-[52px] h-[52px] rounded-full bg-[#10B981] hover:bg-[#059669] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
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
            className="w-full accent-[#10B981] cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-[#CBD5E1] tabular-nums mt-0.5">
            <span>{formatAudioTime(currentSec)}</span>
            <span>{formatAudioTime(durationSec)}</span>
          </div>
        </div>
      </div>

      <div className="text-[11px] text-[#94A3B8]">
        القالب: {ready.templateTitle} · المعلق: {ready.voiceLabel}
      </div>

      <button
        type="button"
        onClick={onSaveToDevice}
        className="w-full h-12 rounded-[14px] bg-[#10B981] hover:bg-[#059669] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>حفظ الملف الصوتي في الجهاز</span>
      </button>

      <button
        type="button"
        onClick={onShareAudio}
        className="w-full h-12 rounded-[14px] border border-[#F59E0B]/70 text-[#FBBF24] hover:bg-[#F59E0B]/10 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Share2 className="w-4 h-4" />
        <span>مشاركة الملف الصوتي</span>
      </button>
    </section>
  );
};
