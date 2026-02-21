import { createContext, useContext, useState, useCallback, useRef } from 'react';

const TTSContext = createContext(null);

export function useTTS() {
    const ctx = useContext(TTSContext);
    if (!ctx) throw new Error('useTTS must be inside TTSProvider');
    return ctx;
}

export function TTSProvider({ children }) {
    const [ttsUrl, setTtsUrl] = useState('http://localhost:8880');
    const [connected, setConnected] = useState(false); // false | 'loading' | true | 'error'
    const [connectionStatus, setConnectionStatus] = useState('Not connected');
    const [playing, setPlaying] = useState(false);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [voice, setVoice] = useState('af_heart');
    const [speed, _setSpeed] = useState(1.0);
    const speedRef = useRef(1.0);
    const setSpeed = useCallback((val) => { _setSpeed(val); speedRef.current = val; }, []);
    const getSpeed = useCallback(() => speedRef.current, []);
    const [voices, setVoices] = useState([
        'af_heart', 'af_bella', 'af_nicole', 'af_sarah', 'af_sky',
        'am_adam', 'am_michael',
        'bf_emma', 'bf_isabella',
        'bm_george', 'bm_lewis',
    ]);
    const [autoScroll, setAutoScroll] = useState(true);
    const [skipShort, setSkipShort] = useState(true);
    const [queueInfo, setQueueInfo] = useState('Idle');
    const [panelOpen, setPanelOpen] = useState(false);

    const audioRef = useRef(null);
    const playingRef = useRef(false);
    const prefetchCache = useRef(new Map());
    const audioCtxRef = useRef(null);

    const getCleanUrl = useCallback(() => {
        return ttsUrl.replace(/\/+$/, '');
    }, [ttsUrl]);

    const connectToTTS = useCallback(async () => {
        setConnected('loading');
        setConnectionStatus('Connecting…');
        try {
            const r = await fetch(getCleanUrl() + '/v1/models', { signal: AbortSignal.timeout(5000) });
            if (r.ok) {
                setConnected(true);
                setConnectionStatus('Connected ✓');
                // Try to fetch voices
                try {
                    const vr = await fetch(getCleanUrl() + '/v1/audio/voices', { signal: AbortSignal.timeout(5000) });
                    if (vr.ok) {
                        const d = await vr.json();
                        const vs = Array.isArray(d) ? d : (d.voices || []);
                        if (vs.length) {
                            setVoices(vs.map(v => typeof v === 'string' ? v : (v.voice_id || v.id || v.name || v)));
                        }
                    }
                } catch { /* ignore voice fetch errors */ }
            } else {
                throw new Error('Bad response');
            }
        } catch {
            setConnected('error');
            setConnectionStatus('Connection failed');
        }
    }, [getCleanUrl]);

    const fetchVoiceList = useCallback(async () => {
        try {
            const r = await fetch(getCleanUrl() + '/v1/audio/voices', { signal: AbortSignal.timeout(5000) });
            if (!r.ok) return;
            const d = await r.json();
            const vs = Array.isArray(d) ? d : (d.voices || []);
            if (vs.length) {
                setVoices(vs.map(v => typeof v === 'string' ? v : (v.voice_id || v.id || v.name || v)));
            }
        } catch { /* ignore */ }
    }, [getCleanUrl]);

    const togglePanel = useCallback(() => {
        setPanelOpen(open => {
            if (!open) {
                // Opening — auto-connect
                setTimeout(() => connectToTTS(), 100);
            }
            return !open;
        });
    }, [connectToTTS]);

    // Ref mutation helpers (avoids lint errors in consumers)
    const setPlayingRef = useCallback((val) => { playingRef.current = val; }, []);
    const getPlayingRef = useCallback(() => playingRef.current, []);
    const setAudioRef = useCallback((val) => { audioRef.current = val; }, []);
    const getAudioRef = useCallback(() => audioRef.current, []);
    const clearPrefetchCache = useCallback(() => { prefetchCache.current.clear(); }, []);
    const getPrefetchCache = useCallback(() => prefetchCache.current, []);

    const stopTTS = useCallback(() => {
        playingRef.current = false;
        setPlaying(false);
        setCurrentIdx(0);
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
        prefetchCache.current.clear();
        setQueueInfo('Idle');
    }, []);

    const value = {
        ttsUrl, setTtsUrl,
        connected, setConnected,
        connectionStatus, setConnectionStatus,
        playing, setPlaying,
        currentIdx, setCurrentIdx,
        voice, setVoice,
        speed, setSpeed,
        voices, setVoices,
        autoScroll, setAutoScroll,
        skipShort, setSkipShort,
        queueInfo, setQueueInfo,
        panelOpen, setPanelOpen,
        setPlayingRef, getPlayingRef,
        setAudioRef, getAudioRef,
        clearPrefetchCache, getPrefetchCache,
        getSpeed,
        getCleanUrl, connectToTTS, fetchVoiceList, togglePanel, stopTTS,
    };

    return (
        <TTSContext.Provider value={value}>
            {children}
        </TTSContext.Provider>
    );
}
