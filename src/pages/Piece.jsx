import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Share2 } from 'lucide-react';
import { COLORS, COMPS, FORMS, MOTIFS, MOTIF_GROUPS, PIGMENTS, REGION_LABEL, byId, similar } from '../lib/data';
import { go, href } from '../lib/router';
import { enrich } from '../lib/linked';
import { setNote, useStore } from '../lib/store';
import Viewer from '../components/Viewer';
import PatternPrint from '../components/PatternPrint';
import { Chip, Grid, SaveButton, Thumb } from '../components/ui';

const START = { mode: 'color', crop: true, grid: 0, mirror: false, steps: 4, detail: 5 };

export default function Piece({ id }) {
  const work = byId.get(`art-${String(id).padStart(3, '0')}`);
  const [ready, setReady] = useState(!work?.linked || work.palette.length > 0 || work.viewOnly);
  useEffect(() => { let on = true; if (!ready) enrich(work).catch(() => {}).finally(() => on && setReady(true)); return () => { on = false; }; }, [work, ready]);
  const { notes, lastResults } = useStore();
  const [opts, setOpts] = useState(START), [copied, setCopied] = useState('');
  const i = work ? lastResults.indexOf(work.id) : -1;
  const at = (k) => (i >= 0 && lastResults[i + k] ? href(`piece/${byId.get(lastResults[i + k]).n}`) : null);
  const prev = at(-1), next = at(1);
  useEffect(() => {
    const k = (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' && next) go(next); if (e.key === 'ArrowLeft' && prev) go(prev); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [prev, next]);
  if (!work) return <p className="py-20 text-center">That piece is not in the collection. <a className="link" href={href('')}>Search the santos</a></p>;
  const copy = async (text, tag) => { try { await navigator.clipboard.writeText(text); setCopied(tag); } catch { setCopied('no'); } setTimeout(() => setCopied(''), 1600); };
  const share = () => (navigator.share ? navigator.share({ title: work.subject.primaryName, url: window.location.href }).catch(() => {}) : copy(window.location.href, 'link'));
  const newMexican = work.region === 'New Mexico' && ['panel', 'bulto', 'altar'].includes(work.form);

  return (
    <>
      <div className="flex items-center justify-between gap-3 mb-4 text-[15px]">
        <button type="button" className="link inline-flex items-center gap-1.5 min-h-11" onClick={() => (window.history.length > 1 ? window.history.back() : go(href('')))}><ArrowLeft className="w-4 h-4" />Back</button>
        {i >= 0 && <div className="flex items-center gap-2">
          <span className="text-umber tabular-nums">{i + 1} of {lastResults.length}</span>
          <a className={`round ${prev ? '' : 'invisible'}`} href={prev || '#/'} aria-label="Previous piece"><ArrowLeft className="w-4 h-4" /></a>
          <a className={`round ${next ? '' : 'invisible'}`} href={next || '#/'} aria-label="Next piece"><ArrowRight className="w-4 h-4" /></a>
        </div>}
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-x-10 gap-y-7">
        <div className="lg:sticky lg:top-24 self-start min-w-0">{ready ? <Viewer work={work} opts={opts} setOpts={setOpts} /> : <div className="grid place-items-center bg-linen border border-sand rounded-xl h-[min(68vh,640px)] text-umber" role="status">Loading from the museum…</div>}</div>
        <div className="space-y-6 min-w-0">
          <header>
            <h1 className="font-display text-[2.5rem] sm:text-5xl font-semibold leading-none text-balance">{work.probable && <span className="italic font-normal">Probably </span>}{work.subject.primaryName}</h1>
            <p className="mt-2 text-[16px] text-umber">{FORMS[work.form].label}, {REGION_LABEL[work.region]}. {COMPS[work.comp]}.</p>
            {work.note && <p className="mt-3 text-[15px] border-l-2 border-terracotta pl-3">{work.note}</p>}
            {work.unreviewed && <p className="mt-3 text-[15px] border-l-2 border-terracotta pl-3">Newly added and not yet reviewed. The subject may be wrong.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <SaveButton id={work.id} full />
              <button type="button" className="btn" onClick={share}><Share2 className="w-4 h-4" />{copied === 'link' ? 'Link copied' : 'Share'}</button>
              <a className="btn" href={href(`saint/${work.subject.id}`)}>All of this subject</a>
            </div>
          </header>

          {work.palette.length > 0 && <section className="panel">
            <h2 className="h2">Palette</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {work.palette.map((p) => (
                <li key={p.hex}><button type="button" onClick={() => copy(p.hex, p.hex)} className="w-full flex items-center gap-3 text-left" aria-label={`Copy ${COLORS[p.family].label} ${p.hex}`}>
                  <span className="w-12 h-12 rounded-lg border border-black/15 shrink-0" style={{ background: p.hex }} />
                  <span className="text-[14px] leading-tight"><strong className="font-medium">{COLORS[p.family].label}</strong><span className="block text-umber font-mono text-[13px]">{copied === p.hex ? 'Copied' : p.hex}</span><span className="block text-umber text-[13px]">{p.pct}% of the piece</span></span>
                </button></li>
              ))}
            </ul>
            {newMexican && <p className="mt-4 text-[14px] leading-relaxed text-umber"><strong className="text-ink font-medium">Period pigments to try:</strong> {[...new Set(work.palette.map((p) => p.family))].map((x) => `${COLORS[x].label.toLowerCase()}: ${PIGMENTS[x]}`).join('; ')}. A suggestion from the tradition, not a test of this piece. <a className="link" href={href('making')}>See the making guide.</a></p>}
            {work.isPlate && <p className="mt-3 text-[14px] leading-relaxed text-umber">This is a 1930s watercolor of the object, so these are the illustrator’s colors.</p>}
          </section>}

          {ready && <PatternPrint work={work} opts={opts} />}

          {work.motifs.length > 0 && <section className="panel">
            <h2 className="h2">What is in it</h2>
            {MOTIF_GROUPS.map((g) => { const ms = work.motifs.filter((m) => MOTIFS[m].group === g.id); return ms.length > 0 && <div key={g.id} className="mt-3"><p className="label">{g.label}</p><div className="flex flex-wrap gap-1.5">{ms.map((m) => <Chip key={m} href={href('', { motifs: m, form: 'all' })}>{MOTIFS[m].label}</Chip>)}</div></div>; })}
          </section>}

          <section className="panel">
            <label htmlFor="note" className="h2 block">Your shop notes</label>
            <textarea id="note" rows={3} value={notes[work.id] || ''} onChange={(e) => setNote(work.id, e.target.value)} placeholder="Wood, sizes, what to change" className="mt-3 w-full p-3 rounded-lg border-2 border-sand bg-parchment text-[16px] focus:border-terracotta outline-none" />
            <p className="text-[13px] text-umber">Saved in this browser only.</p>
          </section>

          {work.versions.length > 0 && <section className="panel">
            <h2 className="h2">Other versions of this one</h2>
            <p className="text-[14px] text-umber mt-1">The same object or painting, recorded again. Compare how the colors shift.</p>
            <div className="mt-3 flex gap-3 overflow-x-auto">{work.versions.map((v) => <a key={v.id} href={href(`piece/${v.n}`)} aria-label={`Version no. ${v.n}`}><Thumb work={v} eager className="h-36 w-auto max-w-none rounded border border-sand hover:border-terracotta" /></a>)}</div>
          </section>}

          <section className="text-[14px] leading-relaxed">
            <h2 className="h2">Record</h2>
            <dl className="mt-2 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 [&_dt]:text-umber">
              <dt>Catalog title</dt><dd>{work.title}</dd><dt>{work.isPlate ? 'Illustrator' : 'Maker'}</dt><dd>{work.maker}</dd>
              <dt>Medium</dt><dd>{work.medium}</dd><dt>Date</dt><dd>{work.era}</dd><dt>License</dt><dd>{work.license}</dd><dt>Number</dt><dd>{work.id}</dd>
            </dl>
            <p className="mt-3 text-umber text-[13px]">{work.citation}</p>
            <a className="link inline-flex items-center gap-1.5 min-h-11" href={work.sourceUrl} target="_blank" rel="noopener noreferrer">Source record<ExternalLink className="w-3.5 h-3.5" /></a>
          </section>
        </div>
      </div>
      <section className="mt-14 border-t border-sand pt-7"><h2 className="font-display text-3xl font-semibold mb-5">Look at these next</h2><Grid works={similar(work, 5)} /></section>
    </>
  );
}
