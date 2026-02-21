import { useEffect } from 'react';

/**
 * Global keyboard shortcuts for playback and navigation.
 *
 * @param {Object} handlers - { onPlayPause, onSkipPrev, onSkipNext, onSkipBack5, onSkipFwd5, onStop, onZoomIn, onZoomOut }
 */
export function useKeyboardShortcuts(handlers) {
    useEffect(() => {
        const onKey = (e) => {
            // Don't trigger shortcuts when user is typing in an input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    handlers.onPlayPause?.();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    if (e.shiftKey) handlers.onSkipBack5?.();
                    else handlers.onSkipPrev?.();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    if (e.shiftKey) handlers.onSkipFwd5?.();
                    else handlers.onSkipNext?.();
                    break;
                case 'Escape':
                    e.preventDefault();
                    handlers.onStop?.();
                    break;
                case 'Equal':
                case 'NumpadAdd':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        handlers.onZoomIn?.();
                    }
                    break;
                case 'Minus':
                case 'NumpadSubtract':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        handlers.onZoomOut?.();
                    }
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [handlers]);
}
