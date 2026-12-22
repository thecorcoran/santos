import { useEffect, useRef, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { FORMS, MOTIFS } from '../lib/data';
import { href } from '../lib/router';
import { resolve } from '../lib/linked';
import { toggleBench, useStore } from '../lib/store';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Chip({ active, onClick, href: to, children, count, disabled, label }) {
  const cls = cx('chip', active && 'chip-on', disabled && 'opacity-40 pointer-events-none');
  const body = <>{children}{count != null && <span className="chip-n">{count}</span>}</>;
  return to ? <a href={to} className={cls}>{body}</a>
    : <button type="button" className={cls} onClick={onClick} aria-pressed={active} aria-label={label} disabled={disabled}>{body}</button>;
}

export function SaveButton({ id, full }) {
  const { bench } = useStore();
  const on = bench.includes(id), Icon = on ? BookmarkCheck : Bookmark;
  return (
    <button type="button" aria-pressed={on} aria-label={on ? 'Remove from workbench' : 'Add to workbench'}
      onClick={(e) => { e.preventDefault(); toggleBench(id); }}
      className={full ? cx('btn', on && 'btn-dark') : cx('grid place-items-center w-10 h-10 rounded-full border transition', on ? 'bg-ink text-parchment border-ink' : 'bg-white/90 border-sand text-umber hover:text-terracotta')}>
      <Icon className="w-[18px] h-[18px]" />{full && (on ? 'On your workbench' : 'Add to workbench')}
    </button>
  );
}

export function Thumb({ work, className, eager }) {
  const [bad, setBad] = useState(false);
  const [src, setSrc] = useState(work.thumb), box = useRef(null);
  useEffect(() => {
    if (work.thumb) { setSrc(work.thumb); return undefined; }
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      io.disconnect();
      resolve(work).then((w) => setSrc(w.thumb)).catch(() => setBad(true));
    }, { rootMargin: '300px' });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, [work]);
  if (!src && !bad) return <div ref={box} className={cx('bg-linen', className)} />;
  return bad ? <div className={cx('grid place-items-center text-sm text-umber', className)}>Image unavailable</div>
    : <img src={src} alt={`${work.subject.primaryName}, ${FORMS[work.form].label.toLowerCase()}`} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} className={className} />;
}

export function WorkCard({ work, eager }) {
  return (
    <article className="relative group min-w-0">
      <a href={href(`piece/${work.n}`)} className="block">
        <div className="aspect-[4/5] bg-linen rounded-lg overflow-hidden border border-sand group-hover:border-terracotta transition">
          <Thumb work={work} eager={eager} className="w-full h-full object-contain p-1.5" />
        </div>
        <div className="flex h-1.5 mt-1.5 rounded-full overflow-hidden" aria-hidden="true">
          {work.palette.slice(0, 6).map((p) => <span key={p.hex} style={{ background: p.hex, flexGrow: p.pct }} />)}
        </div>
        <h3 className="font-display text-[19px] leading-[1.15] font-semibold mt-2 group-hover:text-terracotta">
          {work.probable && <span className="font-normal italic">Probably </span>}{work.subject.primaryName}
        </h3>
        <p className="text-[13px] text-umber mt-0.5">
          {FORMS[work.form].label}{work.versions.length > 0 && `, ${work.versions.length + 1} versions`}
        </p>
      </a>
      <div className="absolute top-1.5 right-1.5"><SaveButton id={work.id} /></div>
    </article>
  );
}

export function Grid({ works }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 sm:gap-x-5 gap-y-7">{works.map((w, i) => <WorkCard key={w.id} work={w} eager={i < 4} />)}</div>;
}

export const MotifChip = ({ id, count }) => <Chip href={href('', { form: 'all', motifs: id })} count={count}>{MOTIFS[id].label}</Chip>;

export function Title({ children, lead }) {
  return (
    <header className="mb-6 max-w-2xl">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.02] text-balance">{children}</h1>
      {lead && <p className="mt-3 text-[16px] leading-relaxed text-umber">{lead}</p>}
    </header>
  );
}
