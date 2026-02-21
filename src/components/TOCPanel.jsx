import { useState, useCallback, useRef as useReactRef } from 'react';

export default function TOCPanel({ open, tocItems, onNavigate }) {
    if (!open) return <div className="toc-panel hidden" />;

    return (
        <div className={`toc-panel ${open ? '' : 'hidden'}`}>
            <div className="toc-head">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                </svg>
                Contents
            </div>
            <div className="toc-body">
                {tocItems.length === 0 ? (
                    <div className="toc-empty">Open a document to see its structure.</div>
                ) : (
                    <TreeNodes nodes={tocItems} depth={0} onNavigate={onNavigate} />
                )}
            </div>
        </div>
    );
}

function TreeNodes({ nodes, depth, onNavigate }) {
    return nodes.map((node, i) => (
        <TreeNode key={`${depth}-${i}`} node={node} depth={depth} onNavigate={onNavigate} />
    ));
}

function TreeNode({ node, depth, onNavigate }) {
    const hasKids = node.children && node.children.length > 0;
    const [expanded, setExpanded] = useState(depth === 0);
    const [active, setActive] = useState(false);
    const childrenRef = useReactRef(null);

    const toggle = useCallback((e) => {
        e.stopPropagation();
        if (!hasKids) return;
        setExpanded(prev => !prev);
    }, [hasKids]);

    const handleNav = useCallback(() => {
        // Clear all active states globally
        document.querySelectorAll('.toc-row.active').forEach(r => r.classList.remove('active'));
        setActive(true);
        onNavigate(node);
    }, [node, onNavigate]);

    const depthClass = `toc-depth-${Math.min(depth, 3)}`;
    const iconSvg = depth === 0
        ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>
        : depth === 1
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
            : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>;

    return (
        <div className={`toc-node ${depthClass}`}>
            <div className={`toc-row ${active ? 'active' : ''}`} onClick={() => { if (hasKids) toggle({ stopPropagation: () => { } }); handleNav(); }}>
                <span
                    className={`toc-chevron ${hasKids ? (expanded ? 'open' : '') : 'leaf'}`}
                    onClick={toggle}
                >
                    ▶
                </span>
                <span className="toc-icon">{iconSvg}</span>
                <span className="toc-label" onClick={(e) => { e.stopPropagation(); handleNav(); }}>
                    {node.label}
                </span>
            </div>
            {hasKids && (
                <div
                    ref={childrenRef}
                    className={`toc-children ${expanded ? '' : 'collapsed'}`}
                    style={expanded ? {} : { maxHeight: 0 }}
                >
                    <TreeNodes nodes={node.children} depth={depth + 1} onNavigate={onNavigate} />
                </div>
            )}
        </div>
    );
}
