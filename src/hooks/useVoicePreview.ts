import { useCallback, useEffect, useRef, useState } from 'react';
import { generateVoicePreviewAudioUrl } from '../engine/audioSynthesizer';

export interface VoicePreviewState {
  loadingVoiceId: string | null;
  playingVoiceId: string | null;
  error: string | null;
}

export function useVoicePreview() {
  const [state, setState] = useState<VoicePreviewState>({
    loadingVoiceId: null,
    playingVoiceId: null,
    error: null,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stopPreview = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      loadingVoiceId: null,
      playingVoiceId: null,
    }));
  }, []);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const togglePreview = useCallback(
    async (voiceId: string) => {
      if (state.playingVoiceId === voiceId || state.loadingVoiceId === voiceId) {
        stopPreview();
        return;
      }

      stopPreview();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({
        loadingVoiceId: voiceId,
        playingVoiceId: null,
        error: null,
      });

      try {
        const audioUrl = await generateVoicePreviewAudioUrl({
          voiceId,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        audio.onended = () => {
          audioRef.current = null;
          setState((prev) => ({
            ...prev,
            playingVoiceId: null,
          }));
        };
        audio.onerror = () => {
          audioRef.current = null;
          setState({
            loadingVoiceId: null,
            playingVoiceId: null,
            error: 'تعذر تشغيل معاينة الصوت في المتصفح.',
          });
        };

        await audio.play();
        if (controller.signal.aborted) {
          audio.pause();
          return;
        }
        setState({
          loadingVoiceId: null,
          playingVoiceId: voiceId,
          error: null,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setState({
          loadingVoiceId: null,
          playingVoiceId: null,
          error: err instanceof Error ? err.message : 'تعذر تحميل معاينة الصوت.',
        });
      }
    },
    [state.loadingVoiceId, state.playingVoiceId, stopPreview]
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return {
    previewState: state,
    togglePreview,
    stopPreview,
    clearError,
  };
}
