import { useCallback, useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { COLORS, COMPS, FORMS, MOTIFS, MOTIF_GROUPS, PRIMARY, REGIONS, REGION_LABEL, SUBJECTS, count, search, splitTokens, subjectById, subjectsFor } from '../lib/data';
import { go, href } from '../lib/router';
import { setLastResults } from '../lib/store';
import SearchBox from '../components/SearchBox';
import { Chip, Grid, cx } from '../components/ui';

const PAGE = 40;
const SANTOS = PRIMARY.filter((w) => FORMS[w.form].santo).length;

export default function Find({ params }) {
  const f = useMemo(() => ({ ...params, form: params.form || 'santos', motifs: params.motifs ? params.motifs.split(',').filter((m) => MOTIFS[m]) : [] }), [params]);
  const update = useCallback((patch) => {
    const n = { ...f, ...patch };
    go(href('', { q: n.q, form: n.form === 'santos' ? '' : n.form, subject: n.subject, motifs: n.motifs.join(','), comp: n.comp, color: n.color, region: n.region, record: n.record }), true);
  }, [f]);
  const onText = useCallback((q) => update({ q }), [update]);
  const [panel, setPanel] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const key = JSON.stringify(f);
  useEffect(() => setShown(PAGE), [key]);

  const results = useMemo(() => search(f), [f]);
  const anyForm = useMemo(() => search(f, 'form'), [f]);
  useEffect(() => setLastResults(results.map((w) => w.id)), [results]);
  const forms = count(anyForm, (w) => w.form);
  const santoN = anyForm.filter((w) => FORMS[w.form].santo).length;
  const motifN = count(results, (w) => w.motifs);
  const topMotifs = Object.entries(motifN).filter(([m, n]) => !f.motifs.includes(m) && n < results.length).sort((a, b) => b[1] - a[1]).slice(0, 14);
  const compN = count(search(f, 'comp'), (w) => w.comp);
  const colorN = count(search(f, 'color'), (w) => w.colors);
  const regionN = count(search(f, 'region'), (w) => w.region);
  const recordN = count(search(f, 'record'), (w) => (w.isPlate ? 'plate' : 'photo'));

  const active = [
    f.subject && [subjectById.get(f.subject)?.primaryName || f.subject, { subject: '' }],
    ...f.motifs.map((m) => [MOTIFS[m].label, { motifs: f.motifs.filter((x) => x !== m) }]),
    f.comp && [COMPS[f.comp], { comp: '' }], f.color && [COLORS[f.color]?.label, { color: '' }],
    f.region && [REGION_LABEL[f.region], { region: '' }],
    f.record && [f.record === 'plate' ? '1930s drawings and prints' : 'Photographs of the piece', { record: '' }],
  ].filter(Boolean);
  const fresh = !active.length && !f.q && f.form === 'santos';
  const otherForms = f.form !== 'all' ? anyForm.length - results.length : 0;

  const ignored = splitTokens(f.q).ignored;
  const related = f.q ? subjectsFor(f.q) : [];

  const pick = (s) => update(s.kind === 'subject' ? { q: '', subject: s.id, form: 'all' } : s.kind === 'motif' ? { q: '', motifs: [...new Set([...f.motifs, s.id])] } : { q: '', color: s.id });

  return (
    <>
      {fresh && (
        <div className="mb-5 max-w-3xl">
          <p className="sm:hidden font-display text-[22px] font-bold leading-none mb-5">Santos &amp; Retablos</p>
          <h1 className="font-display text-[2.6rem] sm:text-6xl font-semibold leading-[0.98] text-balance">Find a santo.<br />Study it. Make one.</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-umber">{SANTOS} santos you can search by what you can see in them: a skull, a red curtain, a jointed arm. Open any one to pull its colors, trace its outline, and print it at the size of your board.</p>
          <p className="mt-2 text-[15px]">A personal study collection. <a className="link" href={href('about')}>About this site</a></p>
        </div>
      )}
      <SearchBox value={f.q || ''} onText={onText} onPick={pick} />

      <nav aria-label="Kind of object" className="mt-4 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-bar pb-1">
        <Chip active={f.form === 'santos'} count={santoN} onClick={() => update({ form: 'santos' })}>All santos</Chip>
        {Object.entries(FORMS).map(([id, x]) => <Chip key={id} active={f.form === id} count={forms[id] || 0} disabled={!forms[id] && f.form !== id} onClick={() => update({ form: id })}>{x.plural}</Chip>)}
      </nav>
      {f.form !== 'santos' && f.form !== 'all' && FORMS[f.form] && <p className="mt-2 text-[14px] text-umber">{FORMS[f.form].hint}.</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={cx('btn', panel && 'btn-dark')} aria-expanded={panel} aria-controls="filters" onClick={() => setPanel(!panel)}><SlidersHorizontal className="w-4 h-4" />Narrow by detail</button>
        {active.map(([label, patch]) => <button key={label} type="button" className="chip chip-on" onClick={() => update(patch)} aria-label={`Remove ${label}`}>{label}<X className="w-3.5 h-3.5" /></button>)}
        {(active.length > 0 || f.q) && <button type="button" className="link text-[14px] px-2 py-2" onClick={() => go(href(''), true)}>Clear all</button>}
      </div>

      {panel && (
        <div id="filters" className="mt-3 bg-white border border-sand rounded-xl p-4 sm:p-6 grid gap-6 lg:grid-cols-2">
          {MOTIF_GROUPS.map((g) => {
            const ms = Object.values(MOTIFS).filter((m) => m.group === g.id && (motifN[m.id] || f.motifs.includes(m.id))).sort((a, b) => (motifN[b.id] || 0) - (motifN[a.id] || 0));
            return ms.length > 0 && (
              <fieldset key={g.id}><legend className="label">{g.label}</legend><div className="flex flex-wrap gap-1.5">
                {ms.map((m) => { const on = f.motifs.includes(m.id); return <Chip key={m.id} active={on} count={motifN[m.id]} onClick={() => update({ motifs: on ? f.motifs.filter((x) => x !== m.id) : [...f.motifs, m.id] })}>{m.label}</Chip>; })}
              </div></fieldset>
            );
          })}
          <fieldset><legend className="label">Colors in the piece</legend><div className="flex flex-wrap gap-1.5">
            {Object.entries(COLORS).map(([id, c]) => <Chip key={id} active={f.color === id} disabled={!colorN[id]} count={colorN[id]} onClick={() => update({ color: f.color === id ? '' : id })}><span className="w-4 h-4 rounded-full border border-black/20" style={{ background: c.hex }} />{c.label}</Chip>)}
          </div></fieldset>
          <fieldset><legend className="label">Pose and layout</legend><div className="flex flex-wrap gap-1.5">
            {Object.entries(COMPS).map(([id, l]) => compN[id] && <Chip key={id} active={f.comp === id} count={compN[id]} onClick={() => update({ comp: f.comp === id ? '' : id })}>{l}</Chip>)}
          </div></fieldset>
          <fieldset><legend className="label">Tradition</legend><div className="flex flex-wrap gap-1.5">
            {REGIONS.map((r) => <Chip key={r} active={f.region === r} disabled={!regionN[r]} count={regionN[r]} onClick={() => update({ region: f.region === r ? '' : r })}>{REGION_LABEL[r]}</Chip>)}
          </div></fieldset>
          <fieldset><legend className="label">What the image is</legend><div className="flex flex-wrap gap-1.5">
            {[['photo', 'Photograph of the piece'], ['plate', '1930s drawing or print']].map(([r, l]) => <Chip key={r} active={f.record === r} disabled={!recordN[r]} count={recordN[r]} onClick={() => update({ record: f.record === r ? '' : r })}>{l}</Chip>)}
          </div></fieldset>
          <label className="block"><span className="label">Saint or subject</span>
            <select value={f.subject || ''} onChange={(e) => update({ subject: e.target.value, ...(e.target.value && { form: 'all' }) })} className="w-full h-12 px-3 rounded-lg border border-sand bg-parchment text-[16px]">
              <option value="">Any</option>{SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.primaryName} ({s.works.length})</option>)}
            </select></label>
        </div>
      )}
      {!panel && topMotifs.length > 0 && !fresh && (
        <div className="mt-3 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-1.5 overflow-x-auto no-bar" aria-label="Details found in these results">
          {topMotifs.map(([m, n]) => <Chip key={m} count={n} onClick={() => update({ motifs: [...f.motifs, m] })}>{MOTIFS[m].label}</Chip>)}
        </div>
      )}

      <div className="mt-5 mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-sand pt-4">
        <p className="text-[15px] font-medium" role="status">{results.length} {results.length === 1 ? 'piece' : 'pieces'}</p>
        {f.subject && <a className="link text-[15px]" href={href(`saint/${f.subject}`)}>How to recognize and make {subjectById.get(f.subject)?.primaryName}</a>}
        {otherForms > 0 && !fresh && <button type="button" className="link text-[15px]" onClick={() => update({ form: 'all' })}>Show {otherForms} more of other kinds</button>}
      </div>

      {results.length > 0 && ignored.length > 0 && <p className="-mt-2 mb-4 text-[15px] text-umber">No piece is tagged “{ignored.join(' ')}”, so these match the rest of your search.</p>}
      {related.length > 0 && results.length < 12 && (
        <div className="mb-6"><p className="label">Saints connected with “{f.q}”</p><div className="flex flex-wrap gap-2">{related.slice(0, 8).map((s) => <Chip key={s.id} count={s.works.length} href={href(`saint/${s.id}`)}>{s.primaryName}</Chip>)}</div></div>
      )}
      {results.length ? <Grid works={results.slice(0, shown)} /> : related.length > 0 ? null : (
        <div className="py-14 text-center max-w-md mx-auto">
          <p className="font-display text-3xl font-semibold">Nothing matches all of that</p>
          <p className="mt-2 text-umber">Remove one of the details above, or browse the <a className="link" href={href('details')}>picture index of details</a> to see the words used here.</p>
          <button type="button" className="btn btn-dark mt-5" onClick={() => go(href(''), true)}>Start over</button>
        </div>
      )}
      {shown < results.length && <div className="mt-10 text-center"><button type="button" className="btn" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, results.length - shown)} more</button></div>}
    </>
  );
}
