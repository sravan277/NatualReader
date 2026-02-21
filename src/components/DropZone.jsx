import { useState, useRef, useCallback } from 'react';

export default function DropZone({ onFileDrop }) {
    const [dragging, setDragging] = useState(false);
    const fileRef = useRef(null);
    const dragCounter = useRef(0);

    const handleDragEnter = useCallback((e) => {
        e.preventDefault();
        dragCounter.current++;
        setDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        dragCounter.current--;
        if (dragCounter.current <= 0) {
            setDragging(false);
            dragCounter.current = 0;
        }
    }, []);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setDragging(false);
        dragCounter.current = 0;
        if (e.dataTransfer.files[0]) {
            onFileDrop(e.dataTransfer.files[0]);
        }
    }, [onFileDrop]);

    return (
        <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
        >
            <div className="dropzone-icon">📄</div>
            <h2>Drop your document here</h2>
            <p>or click below to browse</p>
            <div className="dropzone-formats">
                <span className="format-badge">PDF</span>
                <span className="format-badge">DOCX</span>
                <span className="format-badge">TXT</span>
                <span className="format-badge">MD</span>
            </div>
            <button className="dropzone-btn" onClick={() => fileRef.current?.click()}>
                Choose File
            </button>
            <input
                ref={fileRef}
                type="file"
                className="file-input"
                accept=".pdf,.docx,.doc,.txt,.md"
                onChange={(e) => {
                    onFileDrop(e.target.files[0]);
                    e.target.value = '';
                }}
            />
            <div className="dropzone-shortcut">
                <kbd>Space</kbd> Play · <kbd>←</kbd><kbd>→</kbd> Navigate · <kbd>Esc</kbd> Stop
            </div>
        </div>
    );
}
