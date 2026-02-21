import { useState, useRef, useCallback, useMemo } from 'react';
import { DocumentProvider, useDocument } from './context/DocumentContext';
import { TTSProvider, useTTS } from './context/TTSContext';
import TopBar from './components/TopBar';
import TOCPanel from './components/TOCPanel';
import TTSPanel from './components/TTSPanel';
import DropZone from './components/DropZone';
import PDFViewer from './components/PDFViewer';
import RichViewer from './components/RichViewer';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTTSEngine } from './hooks/useTTSEngine';
import { splitSentences } from './utils/sentenceSplitter';
import { buildTree, flattenOutline } from './utils/tocBuilder';

// Configure pdf.js worker
import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url,
).toString();

function App() {
  return (
    <DocumentProvider>
      <TTSProvider>
        <AppInner />
      </TTSProvider>
    </DocumentProvider>
  );
}

function AppInner() {
  const doc = useDocument();
  const tts = useTTS();
  const engine = useTTSEngine();
  const viewerRef = useRef(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const [htmlContent, setHtmlContent] = useState('');

  // ─── File Loading ───
  const handleFile = useCallback(async (file) => {
    if (!file) return;
    tts.stopTTS();
    setHighlightIdx(-1);
    setHtmlContent('');

    const ext = file.name.split('.').pop().toLowerCase();
    doc.resetDocument();
    doc.setFileName(file.name);

    if (ext === 'pdf') {
      doc.setFileType('pdf');
      doc.showLoading('Loading PDF…');
      await loadPDF(file, doc);
    } else if (ext === 'docx' || ext === 'doc') {
      doc.setFileType('docx');
      doc.showLoading('Converting document…');
      await loadDOCX(file, doc, setHtmlContent);
    } else if (ext === 'txt' || ext === 'md') {
      doc.setFileType('txt');
      doc.showLoading('Reading file…');
      await loadTXT(file, doc, setHtmlContent);
    } else {
      alert('Unsupported format. Use PDF, DOCX, TXT or MD.');
      doc.resetDocument();
      return;
    }
    doc.hideLoading();
  }, [doc, tts]);

  // ─── Highlight & Scroll ───
  const onHighlight = useCallback((idx) => {
    setHighlightIdx(idx);
  }, []);

  const onScroll = useCallback((idx) => {
    if (!tts.autoScroll || !viewerRef.current) return;
    const sent = doc.sentences[idx];
    if (!sent) return;
    const viewer = viewerRef.current;

    if (doc.fileType === 'pdf' && sent.pageNum) {
      // Try to scroll to the actual sentence highlight element within the page
      if (sent.els && sent.els.length && sent.els[0].offsetParent) {
        const el = sent.els[0];
        const sr = el.getBoundingClientRect();
        const vr = viewer.getBoundingClientRect();
        const targetTop = sr.top - vr.top + viewer.scrollTop - viewer.clientHeight / 2 + sr.height / 2;
        viewer.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      } else {
        // Fallback: scroll to page top (sentence elements not rendered yet)
        const pw = document.getElementById(`pdf-page-${sent.pageNum}`);
        if (pw) {
          viewer.scrollTo({ top: pw.offsetTop - 28, behavior: 'smooth' });
        }
      }
    } else if (sent.els && sent.els.length) {
      const el = sent.els[0];
      const sr = el.getBoundingClientRect();
      const vr = viewer.getBoundingClientRect();
      viewer.scrollTo({
        top: sr.top - vr.top + viewer.scrollTop - viewer.clientHeight / 2 + sr.height / 2,
        behavior: 'smooth',
      });
    }
  }, [tts.autoScroll, doc.sentences, doc.fileType]);

  const onSentenceClick = useCallback((idx) => {
    engine.jumpTo(idx, doc.sentences, onHighlight, onScroll);
  }, [engine, doc.sentences, onHighlight, onScroll]);

  // ─── TTS Panel actions ───
  const handlePanelAction = useCallback((action, delta) => {
    if (action === 'togglePlay') {
      if (tts.playing) {
        engine.pause();
        setHighlightIdx(-1);
      } else {
        engine.play(tts.currentIdx, doc.sentences, onHighlight, onScroll);
      }
    } else if (action === 'skip') {
      engine.skip(delta, doc.sentences, onHighlight, onScroll);
    } else if (typeof action === 'number') {
      engine.jumpTo(action, doc.sentences, onHighlight, onScroll);
    }
  }, [engine, tts, doc.sentences, onHighlight, onScroll]);

  // ─── TOC Navigation ───
  const handleTocNav = useCallback((node) => {
    if (node.el) {
      viewerRef.current?.scrollTo({ top: node.el.offsetTop - 18, behavior: 'smooth' });
    } else if (node.pageNum) {
      const pw = document.getElementById(`pdf-page-${node.pageNum}`);
      if (pw && viewerRef.current) {
        viewerRef.current.scrollTo({ top: pw.offsetTop - 14, behavior: 'smooth' });
      }
    }
  }, []);

  // ─── Keyboard Shortcuts ───
  const kbHandlers = useMemo(() => ({
    onPlayPause: () => handlePanelAction('togglePlay'),
    onSkipPrev: () => handlePanelAction('skip', -1),
    onSkipNext: () => handlePanelAction('skip', 1),
    onSkipBack5: () => handlePanelAction('skip', -5),
    onSkipFwd5: () => handlePanelAction('skip', 5),
    onStop: () => {
      tts.stopTTS();
      setHighlightIdx(-1);
    },
    onZoomIn: doc.zoomIn,
    onZoomOut: doc.zoomOut,
  }), [handlePanelAction, tts, doc]);

  useKeyboardShortcuts(kbHandlers);

  // ─── Drag & Drop on the entire viewer ───
  const handleViewerDragOver = useCallback((e) => e.preventDefault(), []);
  const handleViewerDrop = useCallback((e) => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  return (
    <>
      <TopBar
        onFileOpen={handleFile}
        tocOpen={tocOpen}
        onToggleTOC={() => setTocOpen(o => !o)}
      />

      <div className="main-layout">
        <TOCPanel
          open={tocOpen}
          tocItems={doc.tocItems}
          onNavigate={handleTocNav}
        />

        <div className="viewer-wrap" onDragOver={handleViewerDragOver} onDrop={handleViewerDrop}>
          <div className={`loading-overlay ${doc.loading ? 'visible' : ''}`}>
            <div className="spinner" />
            <div className="loading-message">{doc.loadingMessage}</div>
          </div>

          <div className="viewer" ref={viewerRef}>
            {!doc.fileName ? (
              <DropZone onFileDrop={handleFile} />
            ) : doc.fileType === 'pdf' ? (
              <PDFViewer
                highlightIdx={highlightIdx}
                onSentenceClick={onSentenceClick}
                viewerRef={viewerRef}
              />
            ) : (
              <RichViewer
                htmlContent={htmlContent}
                highlightIdx={highlightIdx}
                onSentenceClick={onSentenceClick}
              />
            )}
          </div>
        </div>

        <TTSPanel
          totalSentences={doc.sentences.length}
          onSeek={handlePanelAction}
        />
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════
// FILE LOADERS
// ═══════════════════════════════════════════════════════════
async function loadPDF(file, doc) {
  const ab = await file.arrayBuffer();
  const pdfDoc = await pdfjsLib.getDocument({ data: ab }).promise;
  doc.pdfDocRef.current = pdfDoc;

  const N = pdfDoc.numPages;
  const sentences = [];
  const pageInfo = {};

  for (let p = 1; p <= N; p++) {
    doc.showLoading(`Extracting text… ${p} / ${N}`);

    const page = await pdfDoc.getPage(p);
    const vp1 = page.getViewport({ scale: 1 });
    pageInfo[p] = { w: vp1.width, h: vp1.height };

    const tc = await page.getTextContent();
    let pageStr = '';
    const charMap = [];

    tc.items.forEach(it => {
      const str = it.str;
      if (!str) return;

      const addSpace = pageStr.length > 0 && !pageStr.endsWith(' ') && !str.startsWith(' ') && str.trim().length > 0;
      if (addSpace) { pageStr += ' '; charMap.push(null); }

      const left = it.transform[4];
      const bottom = it.transform[5];
      const width = it.width;
      const height = it.transform[3] || it.height || 12;
      const top = vp1.height - bottom - height;

      const rect = { left, top, width, height };
      const start = pageStr.length;
      pageStr += str;
      for (let i = start; i < pageStr.length; i++) charMap.push(rect);
    });

    const parts = splitSentences(pageStr);
    let cursor = 0;

    parts.forEach(part => {
      const sStart = pageStr.indexOf(part, cursor);
      if (sStart === -1) return;
      const sEnd = sStart + part.length;
      cursor = sEnd;

      const rectsSet = new Set();
      for (let i = sStart; i < sEnd; i++) {
        if (charMap[i]) rectsSet.add(charMap[i]);
      }

      sentences.push({
        idx: sentences.length,
        text: part,
        pageNum: p,
        rects: Array.from(rectsSet),
        els: [],
      });
    });
  }

  doc.pageInfoRef.current = pageInfo;
  doc.setSentences(sentences);

  // Build TOC
  try {
    const outline = await pdfDoc.getOutline();
    if (outline && outline.length) {
      const flat = await flattenOutline(outline, 1, pdfDoc);
      doc.setTocItems(buildTree(flat));
    } else {
      const items = [];
      for (let p = 1; p <= N; p++) items.push({ label: `Page ${p}`, level: 1, pageNum: p, children: [] });
      doc.setTocItems(items);
    }
  } catch {
    const items = [];
    for (let p = 1; p <= N; p++) items.push({ label: `Page ${p}`, level: 1, pageNum: p, children: [] });
    doc.setTocItems(items);
  }
}

async function loadDOCX(file, doc, setHtmlContent) {
  const mammoth = await import('mammoth');
  const ab = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer: ab });
  setHtmlContent(result.value);
  buildTocFromHtml(result.value, doc);
}

async function loadTXT(file, doc, setHtmlContent) {
  const text = await file.text();
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = escaped
    .replace(/^#{3}\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/^#{2}\s+(.+)$/gm, '<h2>$1</h2>')
    .replace(/^#\s+(.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .split(/\n\n+/)
    .map(b => b.startsWith('<h') ? b : `<p>${b.replace(/\n/g, '<br>')}</p>`)
    .join('\n');
  setHtmlContent(html);
  buildTocFromHtml(html, doc);
}

function buildTocFromHtml(html, doc) {
  const parser = new DOMParser();
  const htmlDoc = parser.parseFromString(html, 'text/html');
  const headings = htmlDoc.querySelectorAll('h1,h2,h3,h4');
  const items = Array.from(headings).map(h => ({
    label: h.textContent.trim(),
    level: parseInt(h.tagName[1]),
    el: null,
    children: [],
  }));
  doc.setTocItems(buildTree(items));
}

export default App;
