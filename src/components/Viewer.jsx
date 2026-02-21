import { useState, useRef, useCallback } from 'react';
import { useDocument } from '../context/DocumentContext';
import DropZone from './DropZone';
import PDFViewer from './PDFViewer';
import RichViewer from './RichViewer';

export default function Viewer({ onFileOpen, highlightIdx, onSentenceClick }) {
    const { fileName, fileType, loading, loadingMessage } = useDocument();
    const viewerRef = useRef(null);

    return (
        <div className="viewer-wrap">
            {/* Loading overlay */}
            <div className={`loading-overlay ${loading ? 'visible' : ''}`}>
                <div className="spinner" />
                <div className="loading-message">{loadingMessage}</div>
            </div>

            <div className="viewer" ref={viewerRef}>
                {!fileName ? (
                    <DropZone onFileDrop={onFileOpen} />
                ) : fileType === 'pdf' ? (
                    <PDFViewer
                        highlightIdx={highlightIdx}
                        onSentenceClick={onSentenceClick}
                        viewerRef={viewerRef}
                    />
                ) : (
                    <RichViewerWrapper
                        highlightIdx={highlightIdx}
                        onSentenceClick={onSentenceClick}
                    />
                )}
            </div>
        </div>
    );
}

function RichViewerWrapper({ highlightIdx, onSentenceClick }) {
    const { fileType } = useDocument();
    // htmlContent will be set by App via the document state
    // This wrapper just passes through
    return null; // Replaced by App which renders RichViewer directly
}
