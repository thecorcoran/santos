/** Workbench and notes, kept in this browser only. */
import { useSyncExternalStore } from 'react';

const listeners = new Set();
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
let state = { bench: load('santos-bench', []), notes: load('santos-notes', {}), lastResults: [] };
function set(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem('santos-bench', JSON.stringify(state.bench));
    localStorage.setItem('santos-notes', JSON.stringify(state.notes));
  } catch { /* private browsing: keep it for this visit */ }
  listeners.forEach((l) => l());
}
export const useStore = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
export const toggleBench = (id) => set({ bench: state.bench.includes(id) ? state.bench.filter((x) => x !== id) : [...state.bench, id] });
export const setBench = (ids) => set({ bench: ids });
export const setNote = (id, text) => { const notes = { ...state.notes }; if (text) notes[id] = text; else delete notes[id]; set({ notes }); };
export const setLastResults = (ids) => { state = { ...state, lastResults: ids }; };
