import React, { useEffect } from 'react';
import { Lightbulb, X } from 'lucide-react';
import { QUICK_TAP_TIP_RULES } from '../services/quickTapTip';

/* 30 Nov 2026 (Zeesh): a small tip that drops from the top after a slow week that a quick tap played itself
   (services/quickTapTip.ts says when). Not a popup: it covers no screen, takes no tap to go, and leaves by itself. */
export const QuickTapTip: React.FC<{ title: string; text: string; closeLabel: string; onClose: () => void }> = ({ title, text, closeLabel, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, QUICK_TAP_TIP_RULES.visibleMs);
        return () => clearTimeout(timer);
    }, [onClose]);
    return (
        <div
            role="status"
            aria-live="polite"
            data-quick-tap-tip
            className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,calc(env(safe-area-inset-top)+6px))] z-[61] flex justify-center px-4"
        >
            <div
                onClick={onClose}
                className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-amber-300/20 bg-zinc-950/95 px-3.5 py-3 text-left shadow-[0_14px_40px_rgba(0,0,0,0.5)] backdrop-blur animate-in slide-in-from-top-6 fade-in duration-300"
            >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Lightbulb size={17} />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold leading-tight text-white">{title}</div>
                    <div className="mt-0.5 text-xs leading-snug text-zinc-400">{text}</div>
                </div>
                <button type="button" aria-label={closeLabel} onClick={event => { event.stopPropagation(); onClose(); }}
                    className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500">
                    <X size={15} />
                </button>
            </div>
        </div>
    );
};
