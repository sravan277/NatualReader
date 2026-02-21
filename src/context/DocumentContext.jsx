import { createContext, useContext, useState, useCallback, useRef } from 'react';

const DocumentContext = createContext(null);

export function useDocument() {
    const ctx = useContext(DocumentContext);
    if (!ctx) throw new Error('useDocument must be inside DocumentProvider');
    return ctx;
}

export function DocumentProvider({ children }) {
    const [fileName, setFileName] = useState(null);
    const [fileType, setFileType] = useState(null); // 'pdf' | 'docx' | 'txt'
    const [sentences, setSentences] = useState([]); // { idx, text, pageNum?, rects?, els? }
    const [tocItems, setTocItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [inverted, setInverted] = useState(false);
    const [zoom, setZoom] = useState(100);
    const pdfDocRef = useRef(null);
    const pageInfoRef = useRef({});

    const resetDocument = useCallback(() => {
        setFileName(null);
        setFileType(null);
        setSentences([]);
        setTocItems([]);
        pdfDocRef.current = null;
        pageInfoRef.current = {};
        setZoom(100);
    }, []);

    const showLoading = useCallback((msg) => {
        setLoading(true);
        setLoadingMessage(msg);
    }, []);

    const hideLoading = useCallback(() => {
        setLoading(false);
        setLoadingMessage('');
    }, []);

    const zoomIn = useCallback(() => {
        setZoom(z => Math.min(z + 10, 200));
    }, []);

    const zoomOut = useCallback(() => {
        setZoom(z => Math.max(z - 10, 50));
    }, []);

    const toggleInvert = useCallback(() => {
        setInverted(inv => !inv);
    }, []);

    const value = {
        fileName, setFileName,
        fileType, setFileType,
        sentences, setSentences,
        tocItems, setTocItems,
        loading, loadingMessage, showLoading, hideLoading,
        inverted, toggleInvert,
        zoom, zoomIn, zoomOut, setZoom,
        pdfDocRef, pageInfoRef,
        resetDocument,
    };

    return (
        <DocumentContext.Provider value={value}>
            {children}
        </DocumentContext.Provider>
    );
}
