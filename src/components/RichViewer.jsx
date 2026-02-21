import { useEffect, useRef } from 'react';
import { useDocument } from '../context/DocumentContext';
import { splitSentences } from '../utils/sentenceSplitter';

/**
 * Renders HTML content from DOCX/TXT/MD with sentence-level spans.
 */
export default function RichViewer({ htmlContent, highlightIdx, onSentenceClick }) {
    const { sentences, setSentences, zoom, inverted } = useDocument();
    const containerRef = useRef(null);
    const wrappedRef = useRef(false);

    // Wrap sentences in spans after HTML is rendered
    useEffect(() => {
        if (!containerRef.current || !htmlContent || wrappedRef.current) return;
        wrappedRef.current = true;

        const newSentences = [];
        const elements = containerRef.current.querySelectorAll('p, li, td, th');

        elements.forEach(el => {
            const text = el.textContent.trim();
            if (!text) return;

            const parts = splitSentences(text);
            el.innerHTML = '';

            parts.forEach((s, i, arr) => {
                if (!s.trim()) return;
                const span = document.createElement('span');
                span.className = 'sentence';
                span.textContent = s;
                const idx = newSentences.length;
                span.title = 'Click to read from here';
                span.addEventListener('click', () => onSentenceClick(idx));

                newSentences.push({
                    idx,
                    text: s,
                    pageNum: null,
                    rects: null,
                    els: [span],
                });

                el.appendChild(span);
                if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
            });
        });

        setSentences(newSentences);
    }, [htmlContent, setSentences, onSentenceClick]);

    // Highlight active sentence
    useEffect(() => {
        if (!containerRef.current) return;
        containerRef.current.querySelectorAll('.reading').forEach(el => el.classList.remove('reading'));
        if (highlightIdx >= 0 && highlightIdx < sentences.length) {
            const sent = sentences[highlightIdx];
            if (sent?.els) {
                sent.els.forEach(el => el.classList.add('reading'));
            }
        }
    }, [highlightIdx, sentences]);

    const style = {
        maxWidth: '800px',
        fontSize: (zoom / 100) + 'rem',
    };

    return (
        <div
            ref={containerRef}
            className={`doc-container ${inverted ? 'inverted' : ''}`}
            style={style}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
    );
}
