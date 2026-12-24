import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { prepare } from '../lib/study';
import { Chip } from './ui';

export default function Viewer({ work, opts, setOpts }) {
  const host = useRef(null), stage = useRef(null), pts = useRef(new Map());
  const [size, setSize] = useState(null), [err, setErr] = useState('');
  const [v, setV] = useState({ z: 1, x: 0, y: 0 });
  const [ready, setReady] = useState(null), [busy, setBusy] = useState(false);
  const { mode, crop, grid, mirror, steps, detail, dark } = opts;
  useEffect(() => setV({ z: 1, x: 0, y: 0 }), [work.id, crop]);
  // Measuring the picture is slow, so it happens only when the picture itself changes.
  useEffect(() => {
    let live = true;
    setErr(''); setBusy(mode !== 'color');
    const start = setTimeout(() => {
      prepare(work, { mode, crop, mirror }).then((p) => { if (live) { setReady(p); setBusy(false); } })
        .catch(() => { if (live) { setErr('This image did not load.'); setBusy(false); } });
    }, mode === 'color' ? 0 : 40); // lets the button light up first
    return () => { live = false; clearTimeout(start); };
  }, [work, mode, crop, mirror]);
  // Moving a slider only repaints, once per screen refresh.
  useEffect(() => {
    if (!ready) return undefined;
    const frame = requestAnimationFrame(() => {
      const c = ready.canvas;
      ready.paint({ steps, detail, dark });
      if (!host.current || host.current.firstChild === c) return;
      c.className = 'block w-full h-full'; c.setAttribute('role', 'img');
      c.setAttribute('aria-label', `${work.subject.primaryName}, ${mode === 'lines' ? 'outline' : mode === 'values' ? 'light and dark steps' : 'in color'}`);
      host.current.replaceChildren(c); setSize([c.width, c.height]);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, steps, detail, dark]);

  const zoom = (z, cx = 0, cy = 0) => setV((o) => {
    const n = Math.min(8, Math.max(1, z)); if (n === 1) return { z: 1, x: 0, y: 0 };
    const k = n / o.z; return { z: n, x: cx - (cx - o.x) * k, y: cy - (cy - o.y) * k };
  });
  const mid = () => {
    const p = [...pts.current.values()], r = stage.current.getBoundingClientRect();
    const x = p.reduce((s, q) => s + q.x, 0) / p.length - r.left - r.width / 2, y = p.reduce((s, q) => s + q.y, 0) / p.length - r.top - r.height / 2;
    return { x, y, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const move = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    const a = mid(); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = mid();
    setV((o) => {
      const z = a.d && b.d ? Math.min(8, Math.max(1, (o.z * b.d) / a.d)) : o.z, k = z / o.z;
      return z === 1 ? { z: 1, x: 0, y: 0 } : { z, x: b.x - (a.x - o.x) * k, y: b.y - (a.y - o.y) * k };
    });
  };
  const up = (e) => pts.current.delete(e.pointerId);
  // Fit the stage to the piece so the grid squares stay square.
  const ratio = size ? size[0] / size[1] : work.px[0] / work.px[1];
  const rows = size ? (grid * size[1]) / size[0] : 0;
  const set = (p) => setOpts({ ...opts, ...p });
  return (
    <div>
      <div ref={stage} className="relative bg-linen border border-sand rounded-xl overflow-hidden grid place-items-center h-[min(52vh,640px)] sm:h-[min(68vh,640px)] select-none"
        style={{ touchAction: v.z > 1 ? 'none' : 'pan-y', cursor: v.z > 1 ? 'grab' : 'zoom-in' }}
        onPointerDown={(e) => { if (e.target.closest('button')) return; pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (v.z > 1 || pts.current.size > 1) stage.current.setPointerCapture(e.pointerId); }}
        onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
        onDoubleClick={(e) => { const r = stage.current.getBoundingClientRect(); zoom(v.z > 1 ? 1 : 2.5, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }}>
        {err ? <p className="text-umber px-8 text-center">{err}</p> : (
          <div className="absolute inset-3 grid place-items-center pointer-events-none" style={{ transform: `translate(${v.x}px,${v.y}px) scale(${v.z})`, containerType: 'size' }}>
            <div className="relative" style={{ width: `min(100cqw, calc(100cqh * ${ratio}))`, aspectRatio: ratio }}>
              <div ref={host} className="w-full h-full" />
              {grid > 0 && size && (
                <svg className="study-grid absolute inset-0 w-full h-full" viewBox={`0 0 ${grid} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
                  {Array.from({ length: grid + 1 }, (_, i) => <path key={`x${i}`} d={`M${i} 0V${rows}`} />)}
                  {Array.from({ length: Math.floor(rows) + 1 }, (_, i) => <path key={`y${i}`} d={`M0 ${i}H${grid}`} />)}
                  
                </svg>
              )}
            </div>
          </div>
        )}
        {busy && <p role="status" className="absolute top-2.5 left-2.5 px-3 py-1.5 rounded-full bg-white/90 border border-sand text-[13px]">{mode === 'lines' ? 'Finding the lines' : 'Finding the tones'}</p>}
        <div className="absolute bottom-2.5 right-2.5 flex gap-1.5">
          {v.z > 1 && <button type="button" className="round" aria-label="Reset zoom" onClick={() => zoom(1)}><RotateCcw className="w-4 h-4" /></button>}
          <button type="button" className="round" aria-label="Zoom out" onClick={() => zoom(v.z / 1.5)}><Minus className="w-5 h-5" /></button>
          <button type="button" className="round" aria-label="Zoom in" onClick={() => zoom(v.z * 1.5)}><Plus className="w-5 h-5" /></button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ways to look at this piece">
        <Chip active={mode === 'color'} onClick={() => set({ mode: 'color' })}>Color</Chip>
        <Chip active={mode === 'lines'} onClick={() => set({ mode: 'lines' })}>Outline to trace</Chip>
        <Chip active={mode === 'values'} onClick={() => set({ mode: 'values' })}>Light and dark</Chip>
        <Chip active={grid > 0} onClick={() => set({ grid: grid ? 0 : 6 })}>Grid</Chip>
        <Chip active={mirror} onClick={() => set({ mirror: !mirror })}>Mirror</Chip>
        {work.isolated && <Chip active={crop} onClick={() => set({ crop: !crop })}>Crop to piece</Chip>}
      </div>
      {(mode !== 'color' || grid > 0) && (
        <div className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[14px]">
          {mode === 'lines' && <Range label="Line darkness" min={1} max={10} step={0.5} value={dark} onChange={(d) => set({ dark: d })} />}
          {mode === 'lines' && <Range label="Line detail" min={1} max={10} step={0.5} value={detail} onChange={(d) => set({ detail: d })} />}
          {mode === 'values' && <Range label="Steps of tone" min={2} max={7} value={steps} onChange={(s) => set({ steps: s })} />}
          {grid > 0 && <Range label="Squares across" min={2} max={16} value={grid} onChange={(g) => set({ grid: g })} />}
        </div>
      )}
    </div>
  );
}
function Range({ label, value, onChange, ...p }) {
  return <label className="flex items-center gap-3 min-h-11"><span className="w-28 shrink-0">{label}</span><input type="range" className="flex-1 min-w-0 h-11 accent-[#a34828]" value={value} onChange={(e) => onChange(+e.target.value)} {...p} /><output className="w-7 text-right tabular-nums">{value}</output></label>;
}
