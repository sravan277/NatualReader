/**
 * Improved sentence splitter that handles abbreviations, decimals, ellipsis, etc.
 */

const ABBREVIATIONS = new Set([
    'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'ave', 'blvd',
    'vs', 'etc', 'inc', 'ltd', 'corp', 'dept', 'univ', 'assn', 'bros',
    'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
    'fig', 'eq', 'vol', 'no', 'pp', 'ed', 'rev', 'approx', 'est',
    'i.e', 'e.g', 'cf', 'al',
]);

export function splitSentences(text) {
    if (!text || !text.trim()) return [];

    const results = [];
    let current = '';

    // Simple state machine approach
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        current += ch;

        // Check for sentence-ending punctuation
        if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
            // Consume trailing quotes and closing punctuation
            while (i + 1 < text.length && /["\u201d\u2019')]/.test(text[i + 1])) {
                i++;
                current += text[i];
            }

            // Check if this is truly a sentence end
            if (ch === '.') {
                // Check for abbreviation — look back for the word before the dot
                const wordMatch = current.slice(0, -1).match(/(\w+)$/);
                if (wordMatch && ABBREVIATIONS.has(wordMatch[1].toLowerCase())) {
                    continue; // Not a sentence end
                }

                // Check for decimal number (e.g., "3.14")
                if (i + 1 < text.length && /\d/.test(text[i + 1]) && /\d$/.test(current.slice(0, -1))) {
                    continue;
                }

                // Check for initials (single letter before dot)
                if (wordMatch && wordMatch[1].length === 1 && wordMatch[1] === wordMatch[1].toUpperCase()) {
                    // Could be an initial like "J." — check if next char is also uppercase (another initial)
                    const nextNonSpace = text.slice(i + 1).match(/\s*(\S)/);
                    if (nextNonSpace && /[A-Z]/.test(nextNonSpace[1])) {
                        continue;
                    }
                }

                // Check for ellipsis written as multiple dots
                if (i + 1 < text.length && text[i + 1] === '.') {
                    continue;
                }
            }

            // We have a sentence end — push if there's content
            const trimmed = current.trim();
            if (trimmed) {
                results.push(trimmed);
            }
            current = '';

            // Skip whitespace after sentence end
            while (i + 1 < text.length && /\s/.test(text[i + 1])) {
                i++;
            }
        }
    }

    // Push remaining text
    const trimmed = current.trim();
    if (trimmed) {
        results.push(trimmed);
    }

    return results;
}
