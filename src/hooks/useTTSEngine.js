import { useCallback, useRef } from 'react';
import { useDocument } from '../context/DocumentContext';
import { useTTS } from '../context/TTSContext';

/**
 * Core TTS engine hook.
 * - Aggressive 3-sentence prefetching
 * - Optimized Audio playback
 * - Auto retry with backoff on failure
 */
export function useTTSEngine() {
    const { sentences } = useDocument();
    const tts = useTTS();
    const retryCount = useRef(0);

    // Speed is NOT sent to the server — we control speed purely
    // client-side via audio.playbackRate so the slider works in real-time.
    const fetchAudioBlob = useCallback(async (text) => {
        const r = await fetch(tts.getCleanUrl() + '/v1/audio/speech', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'kokoro',
                input: text,
                voice: tts.voice,
                response_format: 'wav',
            }),
        });
        if (!r.ok) throw new Error('TTS ' + r.status);
        return r.blob();
    }, [tts.getCleanUrl, tts.voice]);

    const prefetch = useCallback((fromIdx, sentencesArr) => {
        const cache = tts.getPrefetchCache();
        for (let i = fromIdx; i < Math.min(fromIdx + 3, sentencesArr.length); i++) {
            if (cache.has(i)) continue;
            const text = sentencesArr[i]?.text?.trim();
            if (!text || text.length < 5) continue;
            cache.set(i, fetchAudioBlob(text));
        }
    }, [tts.getPrefetchCache, fetchAudioBlob]);

    const getBlob = useCallback(async (idx, text) => {
        const cache = tts.getPrefetchCache();
        if (cache.has(idx)) {
            const blob = await cache.get(idx);
            cache.delete(idx);
            return blob;
        }
        return fetchAudioBlob(text);
    }, [tts.getPrefetchCache, fetchAudioBlob]);

    const playNext = useCallback(async (idx, sentencesArr, onHighlight, onScroll) => {
        if (!tts.getPlayingRef()) return;
        if (idx >= sentencesArr.length) {
            tts.setPlayingRef(false);
            tts.setPlaying(false);
            tts.setQueueInfo('Finished ✓');
            onHighlight(-1);
            return;
        }

        const sent = sentencesArr[idx];
        const text = sent?.text?.trim() || '';
        const shouldSkip = tts.skipShort && text.length < 5;

        if (!text || shouldSkip) {
            tts.setCurrentIdx(idx + 1);
            playNext(idx + 1, sentencesArr, onHighlight, onScroll);
            return;
        }

        tts.setCurrentIdx(idx);
        onHighlight(idx);
        onScroll(idx);
        tts.setQueueInfo(`Reading ${idx + 1} / ${sentencesArr.length}`);

        // Prefetch next 3
        prefetch(idx + 1, sentencesArr);

        try {
            const blob = await getBlob(idx, text);
            if (!tts.getPlayingRef()) return;

            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            // Read speed from ref so we always get the latest slider value
            audio.playbackRate = tts.getSpeed();
            tts.setAudioRef(audio);

            await new Promise((resolve, reject) => {
                audio.onended = resolve;
                audio.onerror = reject;
                audio.play().catch(reject);
            });

            URL.revokeObjectURL(url);
            tts.setAudioRef(null);
            retryCount.current = 0;

            if (tts.getPlayingRef()) {
                tts.setCurrentIdx(idx + 1);
                playNext(idx + 1, sentencesArr, onHighlight, onScroll);
            }
        } catch (e) {
            if (!tts.getPlayingRef()) return;
            console.warn('TTS error:', e);
            retryCount.current++;

            if (retryCount.current > 3) {
                tts.setQueueInfo('⚠ Skipped — TTS error');
                retryCount.current = 0;
                tts.setCurrentIdx(idx + 1);
                await new Promise(r => setTimeout(r, 500));
                if (tts.getPlayingRef()) playNext(idx + 1, sentencesArr, onHighlight, onScroll);
            } else {
                tts.setQueueInfo(`⚠ Retry ${retryCount.current}/3…`);
                await new Promise(r => setTimeout(r, 800 * retryCount.current));
                if (tts.getPlayingRef()) playNext(idx, sentencesArr, onHighlight, onScroll);
            }
        }
    }, [tts, prefetch, getBlob]);

    const play = useCallback((idx, sentencesArr, onHighlight, onScroll) => {
        if (idx !== undefined) tts.setCurrentIdx(idx);
        const startIdx = idx !== undefined ? idx : tts.currentIdx;
        if (!sentencesArr.length) {
            tts.setQueueInfo('No text found');
            return;
        }
        tts.setPlayingRef(true);
        tts.setPlaying(true);
        retryCount.current = 0;
        playNext(startIdx, sentencesArr, onHighlight, onScroll);
    }, [tts, playNext]);

    const pause = useCallback(() => {
        tts.setPlayingRef(false);
        tts.setPlaying(false);
        const audio = tts.getAudioRef();
        if (audio) {
            audio.pause();
            tts.setAudioRef(null);
        }
        tts.setQueueInfo('Paused');
    }, [tts]);

    const skip = useCallback((delta, sentencesArr, onHighlight, onScroll) => {
        const wasPlaying = tts.getPlayingRef();
        const audio = tts.getAudioRef();
        if (audio) {
            audio.pause();
            tts.setAudioRef(null);
        }
        tts.clearPrefetchCache();

        const newIdx = Math.max(0, Math.min(sentencesArr.length - 1, tts.currentIdx + delta));
        tts.setCurrentIdx(newIdx);
        onHighlight(newIdx);

        if (wasPlaying) {
            tts.setPlayingRef(true);
            tts.setPlaying(true);
            playNext(newIdx, sentencesArr, onHighlight, onScroll);
        } else {
            onScroll(newIdx);
        }
    }, [tts, playNext]);

    const jumpTo = useCallback((idx, sentencesArr, onHighlight, onScroll) => {
        const wasPlaying = tts.getPlayingRef();
        const audio = tts.getAudioRef();
        if (audio) {
            audio.pause();
            tts.setAudioRef(null);
        }
        tts.clearPrefetchCache();
        tts.setPlayingRef(false);
        tts.setPlaying(false);
        tts.setCurrentIdx(idx);
        onHighlight(idx);

        if (wasPlaying) {
            play(idx, sentencesArr, onHighlight, onScroll);
        } else {
            onScroll(idx);
        }
    }, [tts, play]);

    return { play, pause, skip, jumpTo };
}
