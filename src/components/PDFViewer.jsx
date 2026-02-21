import { useEffect, useRef, useCallback, useState } from 'react';
import { useDocument } from '../context/DocumentContext';

/**
 * Lazy-loaded PDF viewer with IntersectionObserver.
 * Renders canvas + highlight overlay per page.
 */
export default function PDFViewer({ highlightIdx, onSentenceClick, viewerRef }) {
    const { pdfDocRef, pageInfoRef, sentences, zoom, inverted } = useDocument();
    const [pageStates, setPageStates] = useState({});
    const containerRef = useRef(null);
    const observerRef = useRef(null);
    const canvasRefs = useRef({});
    const renderingPages = useRef(new Set());

    const pdfDoc = pdfDocRef.current;
    const pageInfo = pageInfoRef.current;
    const numPages = pdfDoc?.numPages || 0;

    const renderPage = useCallback(async (pageNum, wrapper) => {
        if (!pdfDoc || renderingPages.current.has(pageNum)) return;
        renderingPages.current.add(pageNum);

        try {
            const page = await pdfDoc.getPage(pageNum);
            const scale = (zoom / 100) * 1.5;
            const vp = page.getViewport({ scale });

            // Clear wrapper
            wrapper.innerHTML = '';

            // Canvas
            const canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            if (inverted) canvas.style.filter = 'invert(1) hue-rotate(180deg)';
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
            wrapper.appendChild(canvas);
            canvasRefs.current[pageNum] = canvas;

            // Highlight overlay
            const pi = pageInfo[pageNum];
            if (pi) {
                const hlLayer = document.createElement('div');
                hlLayer.className = 'hl-layer';

                const pageSents = sentences.filter(s => s.pageNum === pageNum);
                pageSents.forEach(sent => {
                    sent.els = [];
                    if (sent.rects) {
                        sent.rects.forEach(r => {
                            const box = document.createElement('div');
                            box.className = 'sentence-pdf';
                            box.style.left = (r.left / pi.w * 100) + '%';
                            box.style.top = (r.top / pi.h * 100) + '%';
                            box.style.width = (r.width / pi.w * 100) + '%';
                            box.style.height = (r.height / pi.h * 100) + '%';
                            box.title = 'Click to read from here';
                            box.addEventListener('click', () => onSentenceClick(sent.idx));

                            if (sent.idx === highlightIdx) {
                                box.classList.add('reading');
                            }
                            sent.els.push(box);
                            hlLayer.appendChild(box);
                        });
                    }
                });
                wrapper.appendChild(hlLayer);
            }

            setPageStates(prev => ({ ...prev, [pageNum]: 'done' }));
        } catch (err) {
            console.warn('Canvas render error page ' + pageNum, err);
        } finally {
            renderingPages.current.delete(pageNum);
        }
    }, [pdfDoc, pageInfo, sentences, zoom, inverted, highlightIdx, onSentenceClick]);

    // Setup lazy observer
    useEffect(() => {
        if (!numPages || !viewerRef?.current) return;

        if (observerRef.current) observerRef.current.disconnect();

        observerRef.current = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const p = parseInt(entry.target.dataset.page);
                if (!p) return;
                observerRef.current.unobserve(entry.target);
                renderPage(p, entry.target);
            });
        }, {
            root: viewerRef.current,
            rootMargin: '800px 0px',
            threshold: 0,
        });

        const wrappers = containerRef.current?.querySelectorAll('.pdf-page[data-page]');
        wrappers?.forEach(w => observerRef.current.observe(w));

        return () => observerRef.current?.disconnect();
    }, [numPages, zoom, inverted, renderPage, viewerRef]);

    // Update highlight when highlightIdx changes (without re-rendering pages)
    useEffect(() => {
        if (!containerRef.current) return;
        // Clear old highlights
        containerRef.current.querySelectorAll('.reading').forEach(el => el.classList.remove('reading'));
        // Set new highlight
        if (highlightIdx >= 0 && highlightIdx < sentences.length) {
            const sent = sentences[highlightIdx];
            if (sent?.els) {
                sent.els.forEach(el => el.classList.add('reading'));
            }
        }
    }, [highlightIdx, sentences]);

    // Apply invert to existing canvases
    useEffect(() => {
        Object.values(canvasRefs.current).forEach(canvas => {
            if (canvas) canvas.style.filter = inverted ? 'invert(1) hue-rotate(180deg)' : '';
        });
    }, [inverted]);

    const scale = (zoom / 100) * 1.5;

    return (
        <div ref={containerRef} className="doc-container" style={{ maxWidth: (800 * zoom / 100) + 'px' }}>
            {Array.from({ length: numPages }, (_, i) => {
                const p = i + 1;
                const pi = pageInfo[p];
                const height = pi ? pi.h * scale : 600;

                return (
                    <div
                        key={p}
                        id={`pdf-page-${p}`}
                        className={`pdf-page ${inverted ? 'inverted' : ''}`}
                        data-page={p}
                    >
                        <div className="pdf-placeholder" style={{ height: height + 'px' }}>
                            Page {p}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
