/**
 * Builds a hierarchical tree from a flat list of items with levels.
 * Each item should have { label, level, ...extra }.
 * Returns an array of tree nodes, each with a `children` array.
 */
export function buildTree(flatItems) {
    const root = [];
    const stack = [{ children: root, level: 0 }];

    flatItems.forEach(item => {
        const node = { ...item, children: [] };
        while (stack.length > 1 && stack[stack.length - 1].level >= node.level) {
            stack.pop();
        }
        stack[stack.length - 1].children.push(node);
        stack.push({ level: node.level, children: node.children });
    });

    return root;
}

/**
 * Flattens a PDF outline into an array of { label, level, pageNum }.
 */
export async function flattenOutline(outline, level, pdfDoc) {
    const out = [];
    for (const item of outline) {
        let pageNum = null;
        try {
            let dest = item.dest;
            if (typeof dest === 'string') dest = await pdfDoc.getDestination(dest);
            if (dest && dest[0]) {
                const pageIndex = await pdfDoc.getPageIndex(dest[0]);
                pageNum = pageIndex + 1;
            }
        } catch (e) { /* ignore */ }

        out.push({ label: item.title || '(untitled)', level, pageNum });

        if (item.items && item.items.length) {
            const kids = await flattenOutline(item.items, level + 1, pdfDoc);
            out.push(...kids);
        }
    }
    return out;
}
