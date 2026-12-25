import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import data from '../data/pacheco.json';
import { go, href } from '../lib/router';
import { marks, matches, terms } from '../lib/textsearch';
import { Title, cx } from '../components/ui';

const NOTE = /\[\^(\d+)\]/g;
const notesIn = (s) => [...s.matchAll(NOTE)].map((m) => m[1]);
const VIEWS = [['both', 'Both'], ['en', 'English'], ['es', 'Español']];
const TOTAL = data.groups.reduce((n, g) => n + g.sections.reduce((k, s) => k + s.pairs.length, 0), 0);

/** Bold, italics, page marks and note numbers, with search hits marked. */
function Rich({ text, hits = [] }) {
  return text.split(/(\*\*.+?\*\*|\*.+?\*|\[\^\d+\]|\[p\. \d+\])/).filter(Boolean).map((t, i) => {
    const note = t.match(/^\[\^(\d+)\]$/);
    if (note) return <sup key={i} className="text-terracotta font-semibold px-0.5">{note[1]}</sup>;
    if (/^\[p\. \d+\]$/.test(t)) return <span key={i} className="text-[13px] text-umber tabular-nums whitespace-nowrap">{t}</span>;
    if (/^\*\*.+\*\*$/.test(t)) return <strong key={i}><Rich text={t.slice(2, -2)} hits={hits} /></strong>;
    if (/^\*.+\*$/.test(t)) return <em key={i}><Rich text={t.slice(1, -1)} hits={hits} /></em>;
    return marks(t, hits).map(([s, on], k) => (on ? <mark key={`${i}-${k}`} className="bg-[#F3D9A4] text-ink rounded-[2px]">{s}</mark> : s));
  });
}
const Notes = ({ ids, hits }) => ids.length > 0 && (
  <div className="mt-3 border-l-[3px] border-terracotta bg-linen rounded-r-lg px-4 py-3 space-y-2 text-[14px] leading-relaxed" role="note" aria-label="Modern note">
    {ids.map((n) => <p key={n}><sup className="text-terracotta font-semibold pr-1">{n}</sup><Rich text={data.notes[n]} hits={hits} /></p>)}
  </div>
);

export default function Pacheco({ params }) {
  const q = params.q || '', topic = params.topic || '';
  const [text, setText] = useState(q);
  const [view, setView] = useState('both');
  useEffect(() => setText(q), [q]);
  useEffect(() => {
    if (text === q) return undefined;
    const t = setTimeout(() => go(href('pacheco', { q: text, topic }), true), 200);
    return () => clearTimeout(t);
  }, [text, q, topic]);

  const hits = useMemo(() => terms(q), [q]);
  const groups = useMemo(() => data.groups.filter((g) => !topic || g.id === topic).map((g) => ({
    ...g,
    sections: g.sections.map((s) => ({
      ...s,
      pairs: hits.length ? s.pairs.filter((p) => matches(`${g.title} ${s.title}`, hits) || matches(p.en, hits) || matches(p.es, hits) || notesIn(p.en).some((n) => matches(data.notes[n], hits))) : s.pairs,
    })).filter((s) => s.pairs.length),
  })).filter((g) => g.sections.length), [hits, topic]);
  const found = groups.reduce((n, g) => n + g.sections.reduce((k, s) => k + s.pairs.length, 0), 0);
  const both = view === 'both';

  return (
    <>
      <Title lead="Francisco Pacheco painted and gilded sculpture in Seville. These passages from his Arte de la Pintura tell how it was done and why.">Pacheco, 1649</Title>
      <details className="max-w-3xl mb-6 text-[15px] leading-relaxed">
        <summary className="cursor-pointer font-medium py-1">About this text and translation</summary>
        <div className="mt-2 space-y-3">
          <p>The passages are translated sentence by sentence and nothing is summarized. […] marks a cut, and [p. 413] marks where a page of the 1649 book begins. Headings, numbered notes and other words in square brackets are not Pacheco’s.</p>
          <p>The English was made by Claude, an AI, and has not been checked by a Spanish scholar. The Spanish is in modern spelling, from a published transcription, with some slips corrected from the 1649 edition. Compare the original before quoting either one.</p>
          <p>This is Seville practice. New Mexican santeros worked differently. The Spanish text and the safety pages are linked under <a className="link" href={href('resources')}>Resources</a>.</p>
        </div>
      </details>
      <p className="max-w-3xl mb-6 border-l-[3px] border-terracotta bg-linen rounded-r-lg px-4 py-3 text-[15px] leading-relaxed"><strong>Several of his materials are poisonous,</strong> among them lead, mercury and burned copperas. Numbered notes mark them and suggest safer substitutes.</p>

      <div className="relative max-w-3xl">
        <label htmlFor="pq" className="sr-only">Search Pacheco in English or Spanish</label>
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-terracotta pointer-events-none" />
        <input id="pq" type="search" autoComplete="off" enterKeyHint="search" value={text} placeholder="Search in English or Spanish"
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          className="w-full h-14 pl-12 pr-12 rounded-xl bg-white border-2 border-sand text-[17px] placeholder:text-[#8a7d70] focus:border-terracotta outline-none" />
        {text && <button type="button" aria-label="Clear search" onClick={() => setText('')} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 grid place-items-center text-umber"><X className="w-5 h-5" /></button>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div>
          <label htmlFor="ptopic" className="sr-only">Topic</label>
          <select id="ptopic" value={topic} onChange={(e) => go(href('pacheco', { q: text, topic: e.target.value }), true)} className="h-11 max-w-full px-3 rounded-lg border border-[#cbbda9] bg-white text-[15px]">
            <option value="">All topics</option>
            {data.groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </div>
        <div role="group" aria-label="Language" className="flex gap-2">{VIEWS.map(([v, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cx('chip', view === v && 'chip-on')}>{l}</button>)}</div>
      </div>
      <p className="mt-4 text-[15px] text-umber" aria-live="polite">
        {hits.length ? <>{found === 1 ? '1 passage' : `${found} passages`} for “{q.trim()}”{found === 0 && '. Try one word, or its Spanish name, such as yeso or albayalde.'}</> : `${topic ? found : TOTAL} passages`}
      </p>

      {groups.map((g) => (
        <section key={g.id} className="mt-10">
          <h2 className="font-display text-[2rem] sm:text-4xl font-semibold leading-none pb-3 border-b-2 border-ink">{g.title}</h2>
          {g.note && <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-umber"><Rich text={g.note} /></p>}
          {g.note && <div className="max-w-3xl"><Notes ids={notesIn(g.note)} hits={hits} /></div>}
          {g.sections.map((s) => (
            <article key={s.id} className="pt-7">
              {s.title !== g.title && <h3 className="font-display text-2xl font-semibold leading-tight">{s.title}</h3>}
              <p className="text-[14px] text-umber mt-0.5">{s.cite}</p>
              {both && <div className="hidden md:grid grid-cols-2 gap-x-10 mt-4 text-[13px] font-medium text-umber" aria-hidden="true"><span>Español</span><span>English</span></div>}
              {s.pairs.map((p) => (
                <div key={p.en.slice(0, 60)} className="mt-4 md:mt-3 pb-4 border-b border-sand last:border-0">
                  <div className={cx(both ? 'grid md:grid-cols-2 gap-x-10 gap-y-3' : 'max-w-3xl')}>
                    {view !== 'en' && <p lang="es" className={cx('text-[16px] leading-relaxed', both && 'text-umber md:text-ink')}><Rich text={p.es} hits={hits} /></p>}
                    {view !== 'es' && <p className="text-[16px] leading-relaxed"><Rich text={p.en} hits={hits} /></p>}
                  </div>
                  <div className={cx(!both && 'max-w-3xl')}><Notes ids={notesIn(p.en)} hits={hits} /></div>
                </div>
              ))}
            </article>
          ))}
        </section>
      ))}
    </>
  );
}
