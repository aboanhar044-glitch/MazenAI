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
    <div className="w-full rounded-2xl bg-[#0B1220] border border-slate-800/90 p-5 flex flex-col items-center">
      <div className="w-full flex items-center justify-between pb-3 mb-4 border-b border-slate-800/80">
        <h2 className="text-sm font-bold text-slate-100">معاينة الفيديو العمودي (9:16)</h2>
        {productionState.status === 'completed' && (
          <span className="text-xs text-slate-400 tabular-nums">
            {productionState.durationSeconds} ث · {productionState.scenesCount} مشاهد
          </span>
        )}
      </div>

      {productionState.status === 'processing' && (
        <div className="w-full rounded-xl bg-amber-500/10 border border-amber-500/35 p-3.5 mb-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold text-amber-300 flex-1">
              {productionState.stage}
            </span>
            <span className="text-xs font-bold text-amber-400 tabular-nums">
              {productionState.progress}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#070B14] overflow-hidden mb-2">
            <div
              className="h-full bg-amber-400 transition-all duration-200 rounded-full"
              style={{ width: `${Math.min(100, Math.max(0, productionState.progress))}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-300 tabular-nums">
              الوقت المنقضي: {productionState.elapsedSeconds}s
            </span>
            <button
              type="button"
              onClick={onCancelGeneration}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 hover:text-white px-2 py-1 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>إلغاء</span>
            </button>
          </div>
        </div>
      )}

      {productionState.status === 'error' && (
        <div className="w-full rounded-xl bg-rose-500/12 border border-rose-500/45 p-3.5 mb-4">
          <div className="flex items-center gap-2 mb-1.5 text-rose-400 font-bold text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              تعذر إتمام إنتاج الفيديو ({productionState.elapsedSeconds}s)
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-5 mb-2.5">{productionState.message}</p>
          <button
            type="button"
            onClick={onRetryGeneration}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-400 text-rose-300 hover:bg-rose-500/15 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}

      {/* 9:16 Vertical Preview Frame */}
      <div className="w-full max-w-[280px] aspect-[9/16] rounded-3xl bg-[#030712] border border-slate-800 overflow-hidden relative flex items-center justify-center">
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
                className="absolute inset-0 w-full h-full object-cover opacity-20"
              />
            )}
            <div className="relative z-10 px-6 text-center flex flex-col items-center">
              <Film className="w-10 h-10 text-amber-400/75 mb-3" />
              <p className="text-xs text-slate-300 leading-6">
                اضغط على زر الإنتاج الآن وسيقوم الاستوديو بتوليد الفيديو بالكامل مع إمكانية تخصيص
                أي خيار حسب رغبتك.
              </p>
            </div>
          </div>
        )}
      </div>

      {productionState.status === 'completed' && (
        <div className="w-full mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onSaveToDevice}
            className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>حفظ الفيديو ({productionState.fileExtension.toUpperCase()})</span>
          </button>

          <button
            type="button"
            onClick={onShareVideo}
            className="w-full h-11 rounded-xl border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة الفيديو</span>
          </button>

          {actionFeedback && (
            <div className="w-full rounded-xl bg-emerald-500/12 border border-emerald-500/35 p-3 text-xs text-slate-100">
              {actionFeedback}
            </div>
          )}

          {productionState.voiceoverScript && (
            <div className="w-full pt-3 mt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-bold text-amber-400">النص الصوتي المولّد</span>
                <button
                  type="button"
                  onClick={() => handleCopyScript(productionState.voiceoverScript)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-400 hover:text-white cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedNotice ? 'تم النسخ' : 'نسخ النص'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-6 whitespace-pre-line">
                {productionState.voiceoverScript}
              </p>
            </div>
          )}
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
            className="flex-1 h-1 accent-amber-500 cursor-pointer"
          />
          <span>{formatSec(duration)}</span>
        </div>
      </div>
    </div>
  );
};
