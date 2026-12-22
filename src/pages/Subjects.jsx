import { useState } from 'react';
import { FORMS, MOTIFS, SUBJECTS, count, norm, sortName, subjectById } from '../lib/data';
import { href } from '../lib/router';
import { moifaSearch, spanish } from './More';
import { Chip, Grid, Thumb, Title } from '../components/ui';

const lead = (s) => s.works.find((w) => ['panel', 'bulto'].includes(w.form)) || s.works[0];

export function Subjects() {
  const [q, setQ] = useState('');
  const t = norm(q);
  const list = SUBJECTS.filter((s) => !t || norm([s.primaryName, ...(s.alternateNames || []), s.patronage, ...(s.attributes || [])].join(' ')).includes(t));
  return (
    <>
      <Title lead="Every saint and subject, with their Spanish names and what they are asked for.">Saints and subjects</Title>
      <input type="search" aria-label="Filter by name, patronage or emblem" placeholder="Name, patronage or emblem" value={q} onChange={(e) => setQ(e.target.value)} className="w-full max-w-md h-12 px-4 rounded-lg border-2 border-sand bg-white text-[16px] focus:border-terracotta outline-none mb-6" />
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
        {list.map((s) => (
          <li key={s.id} className="border-t border-sand"><a href={href(`saint/${s.id}`)} className="flex gap-4 py-3 group">
            <Thumb work={lead(s)} className="w-16 h-20 object-cover object-top rounded bg-linen shrink-0" />
            <span className="min-w-0"><span className="block font-display text-[21px] font-semibold leading-tight group-hover:text-terracotta">{s.primaryName}</span>
              <span className="block text-[14px] italic text-umber truncate">{s.alternateNames?.[0]}</span>
              <span className="block text-[14px] text-umber line-clamp-2">{s.works.length} {s.works.length === 1 ? 'piece' : 'pieces'}. {s.patronage}</span></span>
          </a></li>
        ))}
      </ul>
      {!list.length && <p>No subject matches “{q}”.</p>}
    </>
  );
}

export function Subject({ id }) {
  const s = subjectById.get(id);
  if (!s) return <p className="py-20 text-center">No pieces are filed under that name. <a className="link" href={href('saints')}>See all subjects</a></p>;
  const folk = s.works.filter((w) => FORMS[w.form].santo);
  const pool = folk.length >= 3 ? folk : s.works;
  const seen = Object.entries(count(pool, (w) => w.motifs.filter((m) => m !== 'side-view'))).sort((a, b) => b[1] - a[1]);
  const mixed = ['devotional-saints', 'altar-screens', 'mexican-exvoto', 'ayacucho-folk', 'marian-devotion'].includes(id);
  const forms = Object.keys(FORMS).filter((f) => s.works.some((w) => w.form === f));
  return (
    <>
      <p className="mb-3"><a className="link text-[15px]" href={href('saints')}>All saints and subjects</a></p>
      <Title>{s.primaryName}</Title>
      <div className="grid md:grid-cols-2 gap-5 -mt-1 mb-9">
        <div className="text-[16px] leading-relaxed space-y-3">
          {s.alternateNames?.length > 0 && <p><span className="label">Also called</span>{s.alternateNames.join(', ')}</p>}
          {s.patronage && <p><span className="label">{mixed ? 'Used for' : 'Asked for help with'}</span>{s.patronage}</p>}
          {s.attributes?.length > 0 && <p><span className="label">{mixed ? 'Typical features' : 'Traditional emblems'}</span>{s.attributes.join(', ')}</p>}
          {id === 'devotional-saints' && <p>These could not be named with confidence. If you recognize one, edit its line in <code>curation.txt</code>.</p>}
        </div>
        {pool.length >= 3 && seen.length > 0 && (
          <div className="panel">
            <h2 className="h2">What makers put in</h2>
            <p className="text-[14px] text-umber mt-1">Counted across {pool.length} {pool === folk ? 'santos' : 'pieces'} here. The common ones make the figure recognizable; the rare ones are yours to choose.</p>
            <ul className="mt-3 space-y-1">
              {seen.slice(0, 9).map(([m, n]) => <li key={m}><a className="grid grid-cols-[9.5rem_1fr_3.2rem] items-center gap-2 py-1 text-[14px] hover:text-terracotta" href={href('', { subject: id, motifs: m, form: 'all' })}><span>{MOTIFS[m].label}</span><span className="h-2.5 rounded-full bg-linen overflow-hidden"><span className="block h-full bg-terracotta" style={{ width: `${(n / pool.length) * 100}%` }} /></span><span className="tabular-nums text-right text-umber">{n} of {pool.length}</span></a></li>)}
            </ul>
          </div>
        )}
      </div>
      {forms.length > 2 && <div className="flex flex-wrap gap-2 mb-6">{forms.map((f) => <Chip key={f} count={s.works.filter((w) => w.form === f).length} href={href('', { subject: id, form: f })}>{FORMS[f].plural}</Chip>)}</div>}
      <Grid works={s.works} />
      {!mixed && <section className="mt-12 border-t border-sand pt-6 max-w-2xl"><h2 className="h2">Want more examples?</h2><p className="mt-2 text-[16px] leading-relaxed"><a className="link" href={moifaSearch(s)} target="_blank" rel="noopener noreferrer">Search the Museum of International Folk Art for {spanish(s)}</a>, or see <a className="link" href={href('more')}>other large collections</a>.</p></section>}
    </>
  );
}
export { sortName };
