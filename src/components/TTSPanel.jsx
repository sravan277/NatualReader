import { useTTS } from '../context/TTSContext';

export default function TTSPanel({ totalSentences, onSeek }) {
    const tts = useTTS();

    if (!tts.panelOpen) return <div className="tts-panel hidden" />;

    const statusDotClass = tts.connected === true
        ? 'connected'
        : tts.connected === 'error'
            ? 'error'
            : tts.connected === 'loading'
                ? 'loading'
                : '';

    const progressPct = totalSentences > 0
        ? (tts.currentIdx / totalSentences * 100)
        : 0;

    const handleSeek = (e) => {
        if (!totalSentences) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const pct = (e.clientX - rect.left) / rect.width;
        const idx = Math.max(0, Math.min(totalSentences - 1, Math.floor(pct * totalSentences)));
        onSeek(idx);
    };

    return (
        <div className={`tts-panel ${tts.panelOpen ? '' : 'hidden'}`}>
            {/* Connection */}
            <div className="panel-section">
                <div className="panel-label">Connection</div>
                <div className="status-row">
                    <div className={`status-dot ${statusDotClass}`} />
                    <span>{tts.connectionStatus}</span>
                </div>
            </div>

            {/* Playback */}
            <div className="panel-section">
                <div className="panel-label">Playback</div>
                <div className="playback-controls">
                    <button className="ctrl-btn" onClick={() => onSeek('skip', -5)} title="Back 5">⏮</button>
                    <button className="ctrl-btn" onClick={() => onSeek('skip', -1)} title="Previous">⏪</button>
                    <button className="ctrl-btn primary" onClick={() => onSeek('togglePlay')} title={tts.playing ? 'Pause' : 'Play'}>
                        {tts.playing ? '⏸' : '▶'}
                    </button>
                    <button className="ctrl-btn" onClick={() => onSeek('skip', 1)} title="Next">⏩</button>
                    <button className="ctrl-btn" onClick={() => onSeek('skip', 5)} title="Forward 5">⏭</button>
                </div>
                <div className="progress-wrap">
                    <span>{tts.currentIdx}</span>
                    <div className="progress-bg" onClick={handleSeek}>
                        <div className="progress-fill" style={{ width: progressPct + '%' }} />
                    </div>
                    <span>{totalSentences}</span>
                </div>
                <div className="queue-info">{tts.queueInfo}</div>
            </div>

            {/* Speed */}
            <div className="panel-section">
                <div className="panel-label">Speed</div>
                <div className="speed-row">
                    <label>Rate</label>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--accent)' }}>
                        {tts.speed.toFixed(1)}×
                    </span>
                </div>
                <input
                    className="speed-slider"
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={tts.speed}
                    onChange={(e) => tts.setSpeed(parseFloat(e.target.value))}
                />
            </div>

            {/* Voice */}
            <div className="panel-section">
                <div className="panel-label">Voice</div>
                <select
                    className="voice-select"
                    value={tts.voice}
                    onChange={(e) => tts.setVoice(e.target.value)}
                >
                    {tts.voices.map(v => (
                        <option key={v} value={v}>{v}</option>
                    ))}
                </select>
                <button
                    className="tb"
                    style={{ marginTop: '8px', width: '100%', justifyContent: 'center' }}
                    onClick={tts.fetchVoiceList}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 11, height: 11 }}>
                        <polyline points="23 4 23 10 17 10" />
                        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    Reload Voices
                </button>
            </div>

            {/* Options */}
            <div className="panel-section">
                <div className="panel-label">Options</div>
                <div className="option-row">
                    <label>Auto-scroll</label>
                    <label className="toggle-label">
                        <input
                            type="checkbox"
                            checked={tts.autoScroll}
                            onChange={(e) => tts.setAutoScroll(e.target.checked)}
                        />
                        {tts.autoScroll ? 'On' : 'Off'}
                    </label>
                </div>
                <div className="option-row">
                    <label>Skip short lines</label>
                    <label className="toggle-label">
                        <input
                            type="checkbox"
                            checked={tts.skipShort}
                            onChange={(e) => tts.setSkipShort(e.target.checked)}
                        />
                        {tts.skipShort ? 'On' : 'Off'}
                    </label>
                </div>
            </div>

            {/* Stop */}
            <div style={{ padding: '12px 14px', marginTop: 'auto' }}>
                <button className="tb stop-btn" onClick={tts.stopTTS}>
                    ⏹ Stop &amp; Reset
                </button>
            </div>
        </div>
    );
}
