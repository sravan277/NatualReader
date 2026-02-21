import { useRef } from 'react';
import { useDocument } from '../context/DocumentContext';
import { useTTS } from '../context/TTSContext';

export default function TopBar({ onFileOpen, tocOpen, onToggleTOC }) {
    const { inverted, toggleInvert, zoom, zoomIn, zoomOut } = useDocument();
    const tts = useTTS();
    const fileRef = useRef(null);

    return (
        <div className="topbar">
            <span className="logo">Lector</span>
            <div className="topbar-sep" />

            <button className="tb" onClick={() => fileRef.current?.click()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                Open File
            </button>
            <input
                ref={fileRef}
                type="file"
                className="file-input"
                accept=".pdf,.docx,.doc,.txt,.md"
                onChange={(e) => {
                    onFileOpen(e.target.files[0]);
                    e.target.value = '';
                }}
            />

            <div className="topbar-sep" />

            <button className={`tb ${tocOpen ? 'active' : ''}`} onClick={onToggleTOC}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="15" y2="12" />
                    <line x1="3" y1="18" x2="18" y2="18" />
                </svg>
                Contents
            </button>

            <button className={`tb ${inverted ? 'active' : ''}`} onClick={toggleInvert}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 3v18" />
                    <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
                </svg>
                Invert
            </button>

            <button className="tb" onClick={zoomOut}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    <line x1="8" y1="11" x2="14" y2="11" />
                </svg>
            </button>
            <span className="zoom-label">{zoom}%</span>
            <button className="tb" onClick={zoomIn}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    <line x1="11" y1="8" x2="11" y2="14" />
                    <line x1="8" y1="11" x2="14" y2="11" />
                </svg>
            </button>

            <div className="topbar-sep" />

            <button className={`tb ${tts.panelOpen ? 'active' : ''}`} onClick={tts.togglePanel}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                Natural Reader
            </button>

            <div className="topbar-spacer" />

            <input
                className="tts-url-input"
                type="text"
                value={tts.ttsUrl}
                onChange={(e) => tts.setTtsUrl(e.target.value)}
                placeholder="TTS URL"
            />
            <button className="tb" onClick={tts.connectToTTS}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="23 4 23 10 17 10" />
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                Connect
            </button>
        </div>
    );
}
