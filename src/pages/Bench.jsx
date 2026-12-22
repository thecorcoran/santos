import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Printer, Share2, X } from 'lucide-react';
import { COMPS, FORMS, MOTIFS, byId } from '../lib/data';
import { go, href } from '../lib/router';
import { setBench, toggleBench, useStore } from '../lib/store';
import { enrich } from '../lib/linked';
import { inches, render } from '../lib/study';
import { Chip, SaveButton, Title } from '../components/ui';

function Pane({ work, mode, onMeasured }) {
  const host = useRef(null), [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    setErr('');
    (async () => {
      try {
        const fresh = work.linked && !work.palette.length;
        await enrich(work);
        if (fresh && live) onMeasured();
        const c = await render(work, { mode, max: 900 });
        if (live && host.current) { c.className = 'absolute inset-0 w-full h-full object-contain p-2'; host.current.replaceChildren(c); }
      } catch (e) {
        if (!live) return;
        host.current?.replaceChildren();
        setErr(e.name === 'SecurityError' ? 'This museum allows its picture to be shown but not processed.' : 'This picture did not load from the museum.');
      }
    })();
    return () => { live = false; };
  }, [work, mode, onMeasured]);
  return (
    <div className="relative h-72 sm:h-96 bg-linen border border-sand rounded-lg p-2 overflow-hidden grid place-items-center">
      <div ref={host} className="absolute inset-0" role="img" aria-label={work.subject.primaryName} />
      {err && <p className="relative text-umber text-center px-6">{err}</p>}
    </div>
  );
}

export default function Bench({ shared }) {
  const { bench, notes } = useStore();
  const [mode, setMode] = useState('color'), [copied, setCopied] = useState(false), [, remeasured] = useReducer((n) => n + 1, 0);
  const find = (x) => byId.get(`art-${String(x).replace('art-', '').padStart(3, '0')}`);
  const works = (shared ? shared.split(',') : bench).map(find).filter(Boolean);
  const url = `${window.location.origin}${window.location.pathname}${href(`bench/${works.map((w) => w.n).join(',')}`)}`;
  const share = async () => {
    if (navigator.share) { navigator.share({ title: 'Santos workbench', url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { window.prompt('Copy this link', url); }
  };
  const shift = (i, d) => { const b = [...bench], [x] = b.splice(i, 1); b.splice(i + d, 0, x); setBench(b); };
  if (!works.length) return (
    <><Title lead="Save pieces with the bookmark on any picture. They line up here so you can compare faces, hems, and borders, then print the sheet for the shop wall.">Your workbench is clear</Title><a className="btn btn-dark" href={href('')}>Find santos</a></>
  );
  const shares = works.map((w) => new Set(w.motifs));
  const common = works.length > 1 ? [...shares[0]].filter((m) => shares.every((s) => s.has(m))) : [];
  return (
    <>
      <Title lead={common.length ? `All ${works.length} share: ${common.map((m) => MOTIFS[m].label.toLowerCase()).join(', ')}.` : undefined}>{shared ? 'A shared workbench' : 'Your workbench'}</Title>
      <div className="no-print flex flex-wrap gap-2 mb-6">
        {[['color', 'Color'], ['lines', 'Outlines'], ['values', 'Light and dark']].map(([k, l]) => <Chip key={k} active={mode === k} onClick={() => setMode(k)}>{l}</Chip>)}
        <span className="flex-1" />
        {shared && <button type="button" className="btn btn-dark" onClick={() => { setBench([...new Set([...bench, ...works.map((w) => w.id)])]); go(href('bench')); }}>Add all to mine</button>}
        <button type="button" className="btn" onClick={share}><Share2 className="w-4 h-4" />{copied ? 'Link copied' : 'Share'}</button>
        <button type="button" className="btn" onClick={() => window.print()}><Printer className="w-4 h-4" />Print sheet</button>
      </div>
      <div className="bench-grid grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
        {works.map((w, i) => (
          <article key={w.id} className="break-inside-avoid">
            <a href={href(`piece/${w.n}`)}><Pane work={w} mode={mode} onMeasured={remeasured} /></a>
            <div className="flex h-7 mt-2 rounded overflow-hidden">{w.palette.map((p) => <span key={p.hex} title={p.hex} style={{ background: p.hex, flexGrow: Math.max(6, p.pct) }} />)}</div>
            <div className="flex items-start justify-between gap-2 mt-2">
              <div><h2 className="font-display text-2xl font-semibold leading-tight">{w.subject.primaryName}</h2>
                <p className="text-[14px] text-umber">{FORMS[w.form].label}, {COMPS[w.comp].toLowerCase()}. {(!w.linked || w.palette.length > 0) && `At 10" high, ${inches(10 / w.ratio)} wide.`}</p></div>
              {!shared ? <div className="no-print flex gap-1 shrink-0">
                {i > 0 && <button type="button" className="round" aria-label="Move earlier" onClick={() => shift(i, -1)}><ArrowLeft className="w-4 h-4" /></button>}
                {i < works.length - 1 && <button type="button" className="round" aria-label="Move later" onClick={() => shift(i, 1)}><ArrowRight className="w-4 h-4" /></button>}
                <button type="button" className="round" aria-label="Remove from workbench" onClick={() => toggleBench(w.id)}><X className="w-4 h-4" /></button>
              </div> : <SaveButton id={w.id} />}
            </div>
            {w.motifs.length > 0 && <p className="text-[14px] mt-1.5">{w.motifs.map((m) => MOTIFS[m].label).join(', ')}</p>}
            {notes[w.id] && <p className="mt-2 text-[15px] border-l-2 border-terracotta pl-3 whitespace-pre-wrap">{notes[w.id]}</p>}
          </article>
        ))}
      </div>
    </>
  );
}
