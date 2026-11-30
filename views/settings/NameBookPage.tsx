/* ------------------------------------------------------------------------------------------------------------------ *
 * 22 Nov 2026 (NPC names, Zeesh): Settings → Names, the phone book.
 *
 * Every built-in person the player can rename, with search and tabs. A tap opens the rename sheet (the Greenlight
 * working-title look). The book is kept on the phone at once (a few KB); the career is brought up to it once, when the
 * page closes, in short slices behind "Updating names…" (never on a tap: services/nameBookWalk.ts). The list is light:
 * only the rows on screen exist, and their faces are drawn one at a time after the list stops moving.
 * ------------------------------------------------------------------------------------------------------------------ */
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, PenLine, RotateCcw, Search, Users, X } from 'lucide-react';
import type { Player } from '../../types';
import { getPlayerLanguage, t } from '../../services/i18n';
import {
    NAME_BOOK_GROUPS,
    NAME_BOOK_NAME_MAX,
    careerNamesForBookCheck,
    checkBookName,
    getNameBook,
    getNameBookPeople,
    getNameBookPersonFace,
    getNameBookStamp,
    saveNameBook,
    subscribeNameBook,
    tidyBookName,
    type NameBookGroup,
    type NameBookPerson,
} from '../../services/nameBook';
import { applyNameBookToSave, applyNameBookToSaveInSlices } from '../../services/nameBookWalk';

type Tab = NameBookGroup | 'CHANGED';
const ROW_HEIGHT = 78;
const OVERSCAN = 6;

/* faces: one at a time, after the list has been still for a moment, kept for the session */
const drawnFaces = new Map<string, string>();
const useFace = (person: NameBookPerson, allowed: boolean): string | null => {
    const [face, setFace] = useState<string | null>(() => drawnFaces.get(person.id) || null);
    useEffect(() => {
        if (face || !allowed) return;
        let cancelled = false;
        const timer = setTimeout(() => {
            if (cancelled) return;
            try {
                const drawn = getNameBookPersonFace(person);
                drawnFaces.set(person.id, drawn);
                if (!cancelled) setFace(drawn);
            } catch { /* initials stay */ }
        }, 30 + Math.floor(Math.random() * 120));
        return () => { cancelled = true; clearTimeout(timer); };
    }, [allowed, face, person]);
    return face;
};

const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => [...part][0] || '').join('').toUpperCase() || '?';

const Face: React.FC<{ person: NameBookPerson; name: string; allowed: boolean; size?: number }> = ({ person, name, allowed, size = 44 }) => {
    const face = useFace(person, allowed);
    return face
        ? <img src={face} alt="" draggable={false} style={{ width: size, height: size }} className="shrink-0 rounded-full border border-white/10 bg-black object-cover object-top" />
        : <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full border border-white/10 bg-zinc-800 text-xs font-black text-zinc-400">{initialsOf(name)}</span>;
};

interface NameBookPageProps {
    player: Player;
    onUpdatePlayer: (updater: (player: Player) => Player) => void;
    onBack: () => void;
}

export const NameBookPage: React.FC<NameBookPageProps> = ({ player, onUpdatePlayer, onBack }) => {
    const language = getPlayerLanguage(player);
    const tr = (key: string, vars?: Record<string, string | number>) => t(language, key, vars);
    const stamp = useSyncExternalStore(subscribeNameBook, getNameBookStamp, getNameBookStamp);
    const book = useMemo(() => getNameBook(), [stamp]); // eslint-disable-line react-hooks/exhaustive-deps
    const openedWith = useRef(JSON.stringify([getNameBook().names, getNameBook().formerNames]));
    const people = useMemo(() => getNameBookPeople(), []);
    const [tab, setTab] = useState<Tab>('ACTOR');
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState<NameBookPerson | null>(null);
    const [confirmReset, setConfirmReset] = useState(false);
    const [updating, setUpdating] = useState<number | null>(null);
    const [storeFailed, setStoreFailed] = useState(false);
    const careerNames = useMemo(() => careerNamesForBookCheck(player as unknown as Parameters<typeof careerNamesForBookCheck>[0]), [player]);

    const shownName = useCallback((person: NameBookPerson) => book.names[person.id] || person.defaultName, [book]);
    const changedCount = Object.keys(book.names).length;
    const visiblePeople = useMemo(() => {
        const wanted = tidyBookName(query).toLowerCase();
        return people.filter(person => {
            /* a search looks through everyone (a name typed on the Directors tab still finds an actor); "Changed" stays a filter */
            if (tab === 'CHANGED' ? !book.names[person.id] : (!wanted && person.group !== tab)) return false;
            if (!wanted) return true;
            return shownName(person).toLowerCase().includes(wanted) || person.defaultName.toLowerCase().includes(wanted)
                || (person.country || '').toLowerCase().includes(wanted);
        });
    }, [book, people, query, shownName, tab]);
    const tabCounts = useMemo(() => {
        const counts: Record<string, number> = { CHANGED: changedCount };
        for (const person of people) counts[person.group] = (counts[person.group] || 0) + 1;
        return counts;
    }, [changedCount, people]);

    /* the window of rows on screen */
    const scroller = useRef<HTMLDivElement>(null);
    const [view, setView] = useState({ top: 0, height: 640 });
    const [still, setStill] = useState(true);
    useEffect(() => {
        const element = scroller.current;
        if (!element) return;
        let frame = 0;
        let stillTimer: ReturnType<typeof setTimeout> | null = null;
        const measure = () => { frame = 0; setView({ top: element.scrollTop, height: element.clientHeight || 640 }); };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(measure);
            setStill(false);
            if (stillTimer) clearTimeout(stillTimer);
            stillTimer = setTimeout(() => setStill(true), 160);
        };
        measure();
        element.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            element.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) cancelAnimationFrame(frame);
            if (stillTimer) clearTimeout(stillTimer);
        };
    }, []);
    useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [tab, query]);
    const first = Math.max(0, Math.floor(view.top / ROW_HEIGHT) - OVERSCAN);
    const last = Math.min(visiblePeople.length, Math.ceil((view.top + view.height) / ROW_HEIGHT) + OVERSCAN);

    const save = (names: Record<string, string>) => {
        const result = saveNameBook(names);
        setStoreFailed(!result.stored);
    };

    /* closing: the career is brought up to the book once, in slices, only when the book changed during this visit */
    const close = async () => {
        if (updating !== null) return;
        const changed = JSON.stringify([getNameBook().names, getNameBook().formerNames]) !== openedWith.current;
        if (changed) {
            setUpdating(0);
            const from = player;
            const result = await applyNameBookToSaveInSlices(from, getNameBook(), share => setUpdating(share));
            if (result.changed) onUpdatePlayer(prev => (prev === from ? result.player : applyNameBookToSave(prev).player));
            setUpdating(null);
        }
        onBack();
    };

    const tabs: Tab[] = [...NAME_BOOK_GROUPS, 'CHANGED'];
    return (
        <div className="flex flex-col pb-24 pt-4">
            <div className="flex items-center gap-4">
                <button onClick={close} aria-label={tr('settings.names.back')} className="grid min-h-11 min-w-11 place-items-center rounded-full bg-zinc-900 transition-colors hover:bg-zinc-800">
                    <ArrowLeft size={20} className="text-white" />
                </button>
                <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-black uppercase tracking-[0.28em] text-zinc-500">{tr('settings.names.eyebrow')}</div>
                    <h2 className="text-3xl font-bold text-white">{tr('settings.names.title')}</h2>
                </div>
                {changedCount > 0 && (
                    <button onClick={() => setConfirmReset(true)} aria-label={tr('settings.names.resetAll')} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-zinc-900 px-3 text-[11px] font-black uppercase tracking-wider text-zinc-300 hover:bg-zinc-800">
                        {/* a narrow phone shows the icon only, so the title never wraps */}
                        <RotateCcw size={14} /><span className="hidden min-[380px]:inline">{tr('settings.names.resetAll')}</span>
                    </button>
                )}
            </div>
            <p className="mt-2 text-sm leading-snug text-zinc-500">{tr('settings.names.intro')}</p>
            {storeFailed && <p role="status" className="mt-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">{tr('settings.names.storeFailed')}</p>}

            <label className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/70 px-3">
                <Search size={16} className="shrink-0 text-zinc-500" />
                <input
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder={tr('settings.names.search')}
                    className="min-h-11 w-full min-w-0 bg-transparent text-base text-white outline-none placeholder:text-zinc-600"
                    aria-label={tr('settings.names.search')}
                />
                {query && <button onClick={() => setQuery('')} aria-label={tr('settings.names.clearSearch')} className="grid min-h-9 min-w-9 place-items-center text-zinc-500"><X size={16} /></button>}
            </label>

            <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist">
                {tabs.map(item => (
                    <button
                        key={item}
                        role="tab"
                        aria-selected={tab === item}
                        onClick={() => setTab(item)}
                        className={`shrink-0 rounded-full border px-3 py-2 text-xs font-black transition-colors ${tab === item ? 'border-amber-400/50 bg-amber-500/15 text-amber-200' : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-white'}`}
                    >
                        {tr(`settings.names.tab.${item}`)} <span className="opacity-60">{tabCounts[item] || 0}</span>
                    </button>
                ))}
            </div>

            <div ref={scroller} style={{ height: 'max(300px, calc(100dvh - 430px))' }} className="relative mt-3 overflow-y-auto overscroll-contain rounded-3xl border border-white/5 bg-zinc-950/40" data-testid="name-book-list">
                {visiblePeople.length === 0
                    ? <p className="px-4 py-10 text-center text-sm text-zinc-500">{tab === 'CHANGED' && !query ? tr('settings.names.noneChanged') : tr('settings.names.empty')}</p>
                    : (
                        <div style={{ height: visiblePeople.length * ROW_HEIGHT, position: 'relative' }}>
                            {visiblePeople.slice(first, last).map((person, offset) => {
                                const name = shownName(person);
                                const renamed = Boolean(book.names[person.id]);
                                return (
                                    <button
                                        key={person.id}
                                        onClick={() => setEditing(person)}
                                        data-person-id={person.id}
                                        style={{ position: 'absolute', top: (first + offset) * ROW_HEIGHT, left: 0, right: 0, height: ROW_HEIGHT }}
                                        className="flex items-center gap-3 border-b border-white/5 px-4 text-left hover:bg-zinc-900/70"
                                    >
                                        <Face person={person} name={name} allowed={still} />
                                        <span className="min-w-0 flex-1">
                                            {/* no clipped text (house rule): a long name or line wraps, up to two lines each */}
                                            <span className="line-clamp-2 break-words text-[15px] font-black leading-[18px] text-white">{name}</span>
                                            <span className={`mt-0.5 line-clamp-2 break-words text-xs leading-[14px] ${renamed ? 'text-amber-300/80' : 'text-zinc-500'}`}>
                                                {renamed ? tr('settings.names.originally', { name: person.defaultName }) : [tr(`settings.names.role.${person.role}`), person.country].filter(Boolean).join(' · ')}
                                            </span>
                                        </span>
                                        <PenLine size={15} className={`shrink-0 ${renamed ? 'text-amber-300' : 'text-zinc-600'}`} aria-label={renamed ? tr('settings.names.edited') : undefined} />
                                    </button>
                                );
                            })}
                        </div>
                    )}
            </div>

            {editing && (
                <RenameSheet
                    person={editing}
                    current={shownName(editing)}
                    renamed={Boolean(book.names[editing.id])}
                    tr={tr}
                    check={(typed) => checkBookName(editing.id, typed, { book: book.names, playerName: player.name, careerNames })}
                    onClose={() => setEditing(null)}
                    onSave={(name, isDefault) => {
                        const names = { ...book.names };
                        if (isDefault) delete names[editing.id]; else names[editing.id] = name;
                        save(names);
                        setEditing(null);
                    }}
                />
            )}

            {confirmReset && (
                <div className="fixed inset-0 z-[140] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" role="alertdialog" aria-modal="true" aria-labelledby="names-reset-title">
                    <button className="absolute inset-0 cursor-default" onClick={() => setConfirmReset(false)} aria-label={tr('settings.names.cancel')} />
                    <div className="relative w-full overflow-hidden rounded-t-3xl border border-zinc-700 bg-zinc-950 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 shadow-2xl sm:max-w-md sm:rounded-2xl">
                        <h3 id="names-reset-title" className="text-xl font-black text-white">{tr('settings.names.resetAllTitle')}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{tr('settings.names.resetAllText', { count: changedCount })}</p>
                        <div className="mt-5 flex gap-3">
                            <button onClick={() => setConfirmReset(false)} className="min-h-11 flex-1 rounded-xl border border-zinc-700 px-4 text-xs font-black uppercase tracking-wider text-zinc-300">{tr('settings.names.cancel')}</button>
                            <button onClick={() => { save({}); setConfirmReset(false); }} className="min-h-11 flex-1 rounded-xl bg-rose-500 px-4 text-xs font-black uppercase tracking-wider text-white">{tr('settings.names.resetAll')}</button>
                        </div>
                    </div>
                </div>
            )}

            {updating !== null && (
                <div className="fixed inset-0 z-[150] grid place-items-center bg-black/80 px-8 backdrop-blur-sm" role="status" aria-live="polite">
                    <div className="w-full max-w-xs text-center">
                        <Users size={28} className="mx-auto text-amber-300" />
                        <div className="mt-3 text-lg font-black text-white">{tr('settings.names.updating')}</div>
                        <div className="mt-1 text-xs text-zinc-400">{tr('settings.names.updatingSub')}</div>
                        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                            <div className="h-full rounded-full bg-amber-400 transition-[width] duration-150" style={{ width: `${Math.round(Math.max(0.04, updating) * 100)}%` }} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const RenameSheet: React.FC<{
    person: NameBookPerson;
    current: string;
    renamed: boolean;
    tr: (key: string, vars?: Record<string, string | number>) => string;
    check: (typed: string) => ReturnType<typeof checkBookName>;
    onClose: () => void;
    onSave: (name: string, isDefault: boolean) => void;
}> = ({ person, current, renamed, tr, check, onClose, onSave }) => {
    const [typed, setTyped] = useState(current);
    const input = useRef<HTMLInputElement>(null);
    const result = useMemo(() => check(typed), [check, typed]);
    const unchanged = tidyBookName(typed) === current;
    useEffect(() => { input.current?.focus(); input.current?.select(); }, []);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const length = [...tidyBookName(typed)].length;
    return (
        <div className="fixed inset-0 z-[140] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="rename-person-title">
            <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label={tr('settings.names.cancel')} />
            <form
                onSubmit={event => { event.preventDefault(); if (result.ok && !unchanged) onSave(result.name, result.isDefault); }}
                className="relative w-full overflow-hidden rounded-t-3xl border border-zinc-700 bg-zinc-950 shadow-2xl sm:max-w-lg sm:rounded-2xl"
            >
                <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-5 py-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <Face person={person} name={current} allowed size={48} />
                        <div className="min-w-0">
                            <p className="text-[9px] font-black uppercase tracking-[0.24em] text-amber-400">{tr('settings.names.sheetEyebrow')}</p>
                            <h2 id="rename-person-title" className="mt-1 break-words text-xl font-black leading-tight text-white">{current}</h2>
                            <p className="mt-0.5 break-words text-xs text-zinc-500">{renamed ? tr('settings.names.originally', { name: person.defaultName }) : tr(`settings.names.role.${person.role}`)}</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-full p-2 text-zinc-500 hover:bg-zinc-800 hover:text-white" aria-label={tr('settings.names.cancel')}><X size={19} /></button>
                </div>
                <div className="space-y-3 px-5 py-5">
                    <label className="block">
                        <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">{tr('settings.names.sheetLabel')}</span>
                        <input
                            ref={input}
                            value={typed}
                            onChange={event => setTyped(event.target.value)}
                            maxLength={NAME_BOOK_NAME_MAX * 2}
                            dir="auto"
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck={false}
                            className={`w-full rounded-xl border bg-black px-4 py-3.5 text-base font-bold text-white outline-none transition-colors ${!result.ok && !unchanged ? 'border-rose-500/70 focus:border-rose-400' : 'border-zinc-700 focus:border-amber-400'}`}
                            aria-invalid={!result.ok}
                            aria-describedby="rename-person-help"
                        />
                    </label>
                    <div className="flex items-start justify-between gap-4">
                        <p id="rename-person-help" className={`text-xs ${!result.ok && !unchanged ? 'text-rose-400' : 'text-zinc-500'}`}>
                            {!result.ok && !unchanged ? tr(`settings.names.error.${result.reason}`) : tr('settings.names.sheetHelp')}
                        </p>
                        <span className={`shrink-0 font-mono text-[10px] ${length > NAME_BOOK_NAME_MAX ? 'text-rose-400' : 'text-zinc-600'}`}>{length}/{NAME_BOOK_NAME_MAX}</span>
                    </div>
                </div>
                <div className="flex gap-3 border-t border-zinc-800 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
                    {renamed
                        ? <button type="button" onClick={() => onSave(person.defaultName, true)} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 px-3 text-xs font-black uppercase tracking-wider text-zinc-300 hover:bg-zinc-900"><RotateCcw size={14} />{tr('settings.names.resetOne')}</button>
                        : <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-xl border border-zinc-700 px-3 text-xs font-black uppercase tracking-wider text-zinc-300 hover:bg-zinc-900">{tr('settings.names.cancel')}</button>}
                    <button type="submit" disabled={!result.ok || unchanged} className="min-h-11 flex-1 rounded-xl bg-amber-400 px-3 text-xs font-black uppercase tracking-wider text-black disabled:opacity-40">{tr('settings.names.save')}</button>
                </div>
            </form>
        </div>
    );
};

export default NameBookPage;
