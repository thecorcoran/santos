import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { suggest } from '../lib/data';
import { cx } from './ui';

export default function SearchBox({ value, onText, onPick }) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(-1);
  const box = useRef(null), sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { setText(value); sent.current = value; } }, [value]);
  useEffect(() => {
    const t = setTimeout(() => { if (text !== sent.current) { sent.current = text; onText(text); } }, 180);
    return () => clearTimeout(t);
  }, [text, onText]);
  useEffect(() => {
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  const list = useMemo(() => suggest(text), [text]);
  const pick = (s) => { sent.current = ''; setText(''); setOpen(false); setI(-1); onPick(s); };
  return (
    <div ref={box} className="relative">
      <label htmlFor="q" className="sr-only">Search the santos</label>
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-terracotta pointer-events-none" />
      <input id="q" type="search" autoComplete="off" enterKeyHint="search" value={text} role="combobox" aria-expanded={open && list.length > 0} aria-controls="q-list"
        aria-activedescendant={i >= 0 ? `q-${i}` : undefined}
        placeholder="Saint, detail or color"
        onFocus={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); setI(-1); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(list.length - 1, v + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(-1, v - 1)); }
          else if (e.key === 'Enter') { if (i >= 0 && list[i]) pick(list[i]); else { setOpen(false); e.currentTarget.blur(); } }
          else if (e.key === 'Escape') setOpen(false);
        }}
        className="w-full h-14 pl-12 pr-12 rounded-xl bg-white border-2 border-sand text-[17px] placeholder:text-[#8a7d70] focus:border-terracotta outline-none" />
      {text && <button type="button" aria-label="Clear search" onClick={() => setText('')} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 grid place-items-center text-umber"><X className="w-5 h-5" /></button>}
      {open && list.length > 0 && (
        <ul id="q-list" role="listbox" className="absolute z-40 inset-x-0 top-full mt-1.5 bg-white border border-sand rounded-xl shadow-xl overflow-hidden max-h-[60vh] overflow-y-auto">
          {list.map((s, k) => (
            <li key={s.kind + s.id} id={`q-${k}`} role="option" aria-selected={k === i}>
              <button type="button" tabIndex={-1} onClick={() => pick(s)} className={cx('w-full text-left px-4 py-2.5 flex items-center gap-3', k === i ? 'bg-linen' : 'hover:bg-parchment')}>
                <span className="min-w-0 flex-1"><span className="block text-[16px] font-medium truncate">{s.label}</span><span className="block text-[13px] text-umber truncate">{s.sub}</span></span>
                <span className="text-[13px] text-umber tabular-nums">{s.n}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
