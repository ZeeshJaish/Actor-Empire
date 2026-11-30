/* Week-speed Phase 3b (26 Nov 2026): finished records kept as text. A page is one string of lines; only the last page ever
   changes, so a page that is full is never written, copied or walked again. A line is kept to one byte a character (a
   character above Latin-1, such as a curly quote, makes V8 keep the whole page at two bytes a character): such characters
   and the backslash are written as \\uXXXX and \\\\, and read back exactly. */
const NEEDS_WRITING = /[\\\u0100-\uffff]/;

export const oneByteLine = (line: string): string => {
    if (!NEEDS_WRITING.test(line)) return line;
    let out = '';
    for (let index = 0; index < line.length; index += 1) {
        const code = line.charCodeAt(index);
        if (code === 92) out += '\\\\';
        else if (code > 255) out += `\\u${code.toString(16).padStart(4, '0')}`;
        else out += String.fromCharCode(code);
    }
    return out;
};

export const wholeLine = (line: string): string => line.indexOf('\\') < 0 ? line
    : line.replace(/\\(\\|u([0-9a-f]{4}))/g, (_match, _kind, hex) => hex ? String.fromCharCode(parseInt(hex, 16)) : '\\');

export const pagesOf = (value: unknown): string[] => Array.isArray(value) ? value.filter((page): page is string => typeof page === 'string' && page.length > 0) : [];

const linesOn = (page: string): number => {
    let lines = 1;
    for (let at = page.indexOf('\n'); at >= 0; at = page.indexOf('\n', at + 1)) lines += 1;
    return lines;
};

/** The pages with the lines written after what they hold. */
export const appendLines = (pages: readonly string[], lines: readonly string[], linesPerPage: number): string[] => {
    const next = pages.slice();
    let from = 0;
    if (next.length && lines.length) {
        const room = linesPerPage - linesOn(next[next.length - 1]);
        if (room > 0) { next[next.length - 1] = [next[next.length - 1], ...lines.slice(0, room)].join('\n'); from = room; }
    }
    for (; from < lines.length; from += linesPerPage) next.push(lines.slice(from, from + linesPerPage).join('\n'));
    return next;
};
