import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Copy,
  Download,
  Film,
  Pause,
  Play,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { ProductionState } from '../data/studioModels';

interface VideoPreviewPanelProps {
  productionState: ProductionState;
  actionFeedback: string | null;
  onCancelGeneration: () => void;
  onRetryGeneration: () => void;
  onSaveToDevice: () => void;
  onShareVideo: () => void;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideoPreviewPanel: React.FC<VideoPreviewPanelProps> = ({
  productionState,
  actionFeedback,
  onCancelGeneration,
  onRetryGeneration,
  onSaveToDevice,
  onShareVideo,
}) => {
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleCopyScript = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="w-full rounded-[22px] bg-[#0F172A]/95 border border-[rgba(148,163,184,0.18)] p-4.5 flex flex-col items-center">
      <h2 className="text-sm font-bold text-[#F8FAFC] mb-3.5 text-center">
        معاينة الفيديو الجاهز للنشر (9:16)
      </h2>

      {productionState.status === 'processing' && (
        <div className="w-full rounded-[14px] bg-[#F59E0B]/12 border border-[#F59E0B]/35 p-3.5 mb-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[13px] font-bold text-[#FBBF24] flex-1">
              {productionState.stage}
            </span>
            <span className="text-sm font-bold text-[#F59E0B] tabular-nums">
              {productionState.progress}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#070B14] overflow-hidden mb-2">
            <div
              className="h-full bg-[#F59E0B] transition-all duration-200 rounded-full"
              style={{ width: `${Math.min(100, Math.max(0, productionState.progress))}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#CBD5E1] tabular-nums">
              الوقت المنقضي: {productionState.elapsedSeconds}s
            </span>
            <button
              type="button"
              onClick={onCancelGeneration}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#FB7185] hover:text-white px-2 py-1 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>إلغاء</span>
            </button>
          </div>
        </div>
      )}

      {productionState.status === 'error' && (
        <div className="w-full rounded-[14px] bg-[#E11D48]/14 border border-[#E11D48]/45 p-3.5 mb-3.5">
          <div className="flex items-center gap-2 mb-1.5 text-[#FB7185] font-bold text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              تعذر إتمام إنتاج الفيديو ({productionState.elapsedSeconds}s)
            </span>
          </div>
          <p className="text-[13px] text-[#F8FAFC] leading-5 mb-2.5">
            {productionState.message}
          </p>
          <button
            type="button"
            onClick={onRetryGeneration}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FB7185] text-[#FB7185] hover:bg-[#FB7185]/15 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}

      {/* 9:16 Vertical Preview Frame */}
      <div className="w-full max-w-[280px] aspect-[9/16] rounded-[26px] bg-[#030712] border-2 border-[#1E293B] overflow-hidden relative flex items-center justify-center">
        {productionState.status === 'completed' ? (
          <StudioVideoPlayer
            videoUrl={productionState.videoUrl}
            fallbackDuration={productionState.durationSeconds}
          />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-b from-[#0E1422] to-[#030712]">
            {!heroImgFailed && (
              <img
                src="/images/img_studio_hero.jpg"
                alt="خلفية استوديو الفيديو"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-25"
              />
            )}
            <div className="relative z-10 px-5 text-center flex flex-col items-center">
              <Film className="w-11 h-11 text-[#F59E0B]/75 mb-3" />
              <p className="text-[13px] text-[#CBD5E1] leading-5">
                بعد إدخال البيانات واختيار الصور والضغط على "إنتاج الفيديو"، سيظهر الفيديو
                النهائي هنا للمعاينة والحفظ المباشر.
              </p>
            </div>
          </div>
        )}
      </div>

      {productionState.status === 'completed' && (
        <div className="w-full mt-3.5 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[10px] bg-[#1E293B] py-2 px-1.5 text-center text-[11px] font-semibold text-[#FBBF24] tabular-nums">
              المدة: {productionState.durationSeconds} ث
            </div>
            <div className="rounded-[10px] bg-[#1E293B] py-2 px-1.5 text-center text-[11px] font-semibold text-[#38BDF8] tabular-nums">
              المشاهد: {productionState.scenesCount} · نمط {productionState.layoutMode + 1}
            </div>
          </div>

          <button
            type="button"
            onClick={onSaveToDevice}
            className="w-full h-[50px] rounded-[14px] bg-[#10B981] hover:bg-[#059669] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>حفظ الفيديو ({productionState.fileExtension.toUpperCase()}) الآن</span>
          </button>

          <button
            type="button"
            onClick={onShareVideo}
            className="w-full h-[48px] rounded-[14px] border border-[#F59E0B]/60 text-[#FBBF24] hover:bg-[#F59E0B]/10 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة الفيديو</span>
          </button>

          {actionFeedback && (
            <div className="w-full rounded-[12px] bg-[#10B981]/15 border border-[#10B981]/40 p-3 text-[13px] text-[#F8FAFC]">
              {actionFeedback}
            </div>
          )}

          <div className="w-full rounded-[14px] bg-[#070B14] border border-[rgba(148,163,184,0.18)] p-3.5 mt-1">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-sm font-bold text-[#F59E0B]">النص المنطوق المولد:</span>
              <button
                type="button"
                onClick={() => handleCopyScript(productionState.voiceoverScript)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#38BDF8] hover:text-white cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedNotice ? 'تم النسخ' : 'نسخ النص'}</span>
              </button>
            </div>
            <p className="text-[13px] text-[#CBD5E1] leading-6 whitespace-pre-line">
              {productionState.voiceoverScript}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const StudioVideoPlayer: React.FC<{ videoUrl: string; fallbackDuration: number }> = ({
  videoUrl,
  fallbackDuration,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(Math.max(1, fallbackDuration));

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    setCurrentTime(0);
    setDuration(Math.max(1, fallbackDuration));
    vid.currentTime = 0;
    vid
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [videoUrl, fallbackDuration]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative w-full h-full bg-black">
      <video
        ref={videoRef}
        src={videoUrl}
        loop
        playsInline
        preload="auto"
        className="w-full h-full object-contain"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/70" />

      <div className="absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          className="w-11 h-11 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>

        <div className="w-full flex items-center gap-2 text-[10px] text-white/90 tabular-nums" dir="ltr">
          <span>{formatSec(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={Math.min(currentTime, duration)}
            onChange={(e) => {
              const t = parseFloat(e.target.value);
              setCurrentTime(t);
              if (videoRef.current) videoRef.current.currentTime = t;
            }}
            aria-label="شريط تقدم الفيديو"
            className="flex-1 h-1 accent-[#F59E0B] cursor-pointer"
          />
          <span>{formatSec(duration)}</span>
        </div>
      </div>
    </div>
  );
};
