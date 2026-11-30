/* Week-speed Phase 3b (26 Nov 2026): the career's highlights, written up. Every save adds its notable log lines and news to
   flags.legacyHighlights, which is never cut (a career's records are permanent): 9,011 rows in a 40-year career, about 10 a
   week, each an object that holds its text twice (once as its title, once inside its id). Nothing reads them yet, and no
   new row can touch one that is more than two years old. Those old rows are written up here as plain text, a page of 400
   rows to a string: the same facts in a third of the memory, and nothing to copy or walk every week. Only the last page
   changes. readLegacyHighlights gives every row back, exactly as it was, newest first.

   A row is one line: three letters (kind, tone, impact), the year, the week, where its id comes from, its title, separated
   by tabs. A row that this would not give back exactly is kept as its JSON, on one line. */

import { appendLines, oneByteLine, pagesOf, wholeLine } from './textPages';

export interface HighlightRow {
    id: string;
    week: number;
    year: number;
    absoluteWeek: number;
    title: string;
    kind: 'LOG' | 'NEWS' | 'MESSAGE';
    tone: 'positive' | 'negative' | 'neutral';
    impact?: 'HIGH' | 'MEDIUM' | 'LOW';
}

export const HIGHLIGHT_PAGE_ROWS = 400;

const KIND: Record<string, string> = { LOG: 'L', NEWS: 'N', MESSAGE: 'M' };
const TONE: Record<string, string> = { positive: 'p', negative: 'n', neutral: 'u' };
const IMPACT: Record<string, string> = { HIGH: 'H', MEDIUM: 'M', LOW: 'L' };
const back = (codes: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(codes).map(([name, code]) => [code, name]));
const KIND_OF = back(KIND), TONE_OF = back(TONE), IMPACT_OF = back(IMPACT);

const weekOf = (year: number, week: number): number => (year - 1) * 52 + (week - 1);

const plainLine = (row: HighlightRow): string | null => {
    const kind = KIND[row.kind], tone = TONE[row.tone], impact = row.impact === undefined ? '-' : IMPACT[row.impact];
    if (!kind || !tone || !impact || typeof row.id !== 'string' || typeof row.title !== 'string') return null;
    const tail = `_${row.year}_${row.week}`;
    const head = `${row.kind}_`;
    let source = `!${row.id}`;
    if (row.id.startsWith(head) && row.id.endsWith(tail) && row.id.length >= head.length + tail.length) {
        const inner = row.id.slice(head.length, row.id.length - tail.length);
        const log = /^log_(\d+)_/.exec(inner);
        source = log && inner === `log_${log[1]}_${row.title}` ? `#${log[1]}` : `=${inner}`;
    }
    if (/[\t\n\r]/.test(source) || /[\t\n\r]/.test(row.title)) return null;
    return `${kind}${tone}${impact}\t${row.year}\t${row.week}\t${source}\t${row.title}`;
};

const readRow = (line: string): HighlightRow => {
    if (line.startsWith('{')) return JSON.parse(line);
    const [codes, yearText, weekText, source, title] = line.split('\t');
    const kind = KIND_OF[codes[0]] as HighlightRow['kind'];
    const year = Number(yearText), week = Number(weekText);
    const inner = source[0] === '#' ? `log_${source.slice(1)}_${title}` : source.slice(1);
    const impact = IMPACT_OF[codes[2]] as HighlightRow['impact'];
    return {
        id: source[0] === '!' ? source.slice(1) : `${kind}_${inner}_${year}_${week}`,
        year,
        week,
        absoluteWeek: weekOf(year, week),
        title,
        kind,
        tone: TONE_OF[codes[1]] as HighlightRow['tone'],
        ...(impact ? { impact } : {}),
    };
};

const FIELDS = ['id', 'year', 'week', 'absoluteWeek', 'title', 'kind', 'tone', 'impact'] as const;
const sameRow = (left: any, right: any): boolean => FIELDS.every(field => left[field] === right[field])
    && Object.keys(left).every(key => (FIELDS as readonly string[]).includes(key) || left[key] === undefined);

const writeLine = (row: HighlightRow): string => {
    const line = plainLine(row);
    return oneByteLine(line !== null && sameRow(row, readRow(line)) ? line : JSON.stringify(row));
};

const readLine = (line: string): HighlightRow => readRow(wholeLine(line));

/** Takes the rows older than the cutoff out of the newest-first list and writes them up, oldest first, after what is
 *  already written. */
export const shelveHighlights = <T extends HighlightRow>(newestFirst: T[], writtenPages: unknown, cutoffAbsoluteWeek: number): { live: T[]; pages: string[] } => {
    const pages = pagesOf(writtenPages);
    const old = newestFirst.filter(row => row.absoluteWeek < cutoffAbsoluteWeek);
    if (!old.length) return { live: newestFirst, pages };
    const lines: string[] = [];
    for (let index = old.length - 1; index >= 0; index -= 1) lines.push(writeLine(old[index]));
    return { live: newestFirst.filter(row => !(row.absoluteWeek < cutoffAbsoluteWeek)), pages: appendLines(pages, lines, HIGHLIGHT_PAGE_ROWS) };
};

/** Every highlight of the career, newest first: the live ones and the ones written up. */
export const readLegacyHighlights = (flags: any): HighlightRow[] => {
    const written = pagesOf(flags?.legacyHighlightPages).flatMap(page => page.split('\n').map(readLine)).reverse();
    return [...(Array.isArray(flags?.legacyHighlights) ? flags.legacyHighlights : []), ...written];
};
