import { useSyncExternalStore } from "react";

export const THEMES = {
    emerald: { label: "Emerald", light: "bg-emerald-50", dark: "bg-emerald-600" },
    wood: { label: "Wood", light: "bg-amber-100", dark: "bg-amber-700" },
    ocean: { label: "Ocean", light: "bg-sky-100", dark: "bg-sky-700" },
    slate: { label: "Slate", light: "bg-slate-200", dark: "bg-slate-500" },
};

export type Theme = keyof typeof THEMES;

export const TIMES = [
    { id: "1-0", label: "1 min", kind: "Bullet" },
    { id: "3-2", label: "3 | 2", kind: "Blitz" },
    { id: "5-0", label: "5 min", kind: "Blitz" },
    { id: "10-0", label: "10 min", kind: "Rapid" },
    { id: "none", label: "No clock", kind: "Casual" },
];

export type Settings = { name: string, theme: Theme, sound: boolean };

const KEY = "chess-settings";
const DEFAULTS: Settings = { name: "", theme: "emerald", sound: true };

const load = (): Settings => {
    try {
        const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
        return saved.theme in THEMES ? saved : { ...saved, theme: DEFAULTS.theme };
    } catch {
        return DEFAULTS;
    }
};

let current = load();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

const update = (change: Partial<Settings>) => {
    current = { ...current, ...change };
    try {
        localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
        // Storage can be unavailable in private browsing
    }
    listeners.forEach(listener => listener());
};

export const useSettings = () => [useSyncExternalStore(subscribe, () => current), update] as const;
