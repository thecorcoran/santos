import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { inches, paint, render } from '../lib/study';

const PW = 7.5, PH = 9.4, LAP = 0.5; // printable inches on a Letter page, and overlap for taping

export default function PatternPrint({ work, opts }) {
  const [raw, setRaw] = useState(String(work.originalHeight || 10));
  const [src, setSrc] = useState(null), [busy, setBusy] = useState(false);
  const h = Math.min(60, Math.max(1, parseFloat(raw) || 10)), w = h / work.ratio;
  const tiles = (len, page) => (len <= page ? 1 : Math.ceil((len - LAP) / (page - LAP)));
  const nx = tiles(w, PW), ny = tiles(h, PH), pages = nx * ny;
  useEffect(() => {
    if (!src) return undefined;
    document.body.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); setSrc(null); };
    window.addEventListener('afterprint', done, { once: true });
    const t = setTimeout(() => window.print(), 350);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', done); document.body.classList.remove('printing'); };
  }, [src]);
  async function print() {
    setBusy(true);
    try { const c = await render(work, { ...opts, crop: true, max: 2400 }); let url; try { url = c.toDataURL('image/png'); } catch { url = work.image; } setSrc(url); } catch { /* the viewer already says so */ } finally { setBusy(false); }
  }
  return (
    <section className="panel">
      <h2 className="h2">Make it at size</h2>
      <label className="mt-3 flex items-center gap-3 text-[16px]">Height
        <input inputMode="decimal" value={raw} onChange={(e) => setRaw(e.target.value.replace(/[^\d.]/g, ''))} className="w-20 h-12 text-center text-[18px] rounded-lg border-2 border-sand bg-parchment focus:border-terracotta outline-none" />
        <span>inches → width <strong className="tabular-nums whitespace-nowrap">{inches(w)}</strong></span>
      </label>
      {work.original && <p className="mt-2 text-[15px]"><strong className="font-medium">Size of the original:</strong> {work.original}{work.originalHeight && parseFloat(raw) !== work.originalHeight && <button type="button" className="link ml-2" onClick={() => setRaw(String(work.originalHeight))}>Use that height</button>}</p>}
      <p className="mt-2 text-[14px] text-umber">
        {work.flat ? 'Measured from the image, edge to edge.' : 'Measured from the image, including base and anything held out to the side.'} Proportion {work.ratio >= 1 ? `1 wide to ${work.ratio.toFixed(2)} high` : `${(1 / work.ratio).toFixed(2)} wide to 1 high`}. {work.isPlate && 'The watercolor may not match the original object exactly.'}
      </p>
      <button type="button" className="btn btn-dark mt-4" disabled={busy} onClick={print}><Printer className="w-4 h-4" />{busy ? 'Preparing…' : `Print pattern (${pages} ${pages === 1 ? 'page' : 'pages'})`}</button>
      <p className="mt-2 text-[14px] text-umber">Prints the view chosen above. Set the printer to 100% scale, then check the one-inch bar.</p>
      {src && createPortal(
        <div className="print-root">
          {Array.from({ length: pages }, (_, i) => {
            const x = i % nx, y = Math.floor(i / nx), l = x * (PW - LAP), t = y * (PH - LAP);
            const tw = Math.min(PW, w - l), th = Math.min(PH, h - t);
            return (
              <div className="tile" key={i}>
                <div style={{ position: 'relative', overflow: 'hidden', width: `${tw}in`, height: `${th}in`, outline: '1px dashed #888' }}>
                  {src === work.image
                    ? <div style={{ position: 'absolute', overflow: 'hidden', left: `${-l}in`, top: `${-t}in`, width: `${w}in`, height: `${h}in`, transform: opts.mirror ? 'scaleX(-1)' : 'none' }}>
                      <img src={src} alt="" style={{ position: 'absolute', left: `${(-w * work.box[0]) / work.box[2]}in`, top: `${(-h * work.box[1]) / work.box[3]}in`, width: `${w / work.box[2]}in`, height: `${h / work.box[3]}in`, maxWidth: 'none', filter: paint(work, { ...opts, shown: h * 96 }) || undefined }} />
                    </div>
                    : <img src={src} alt="" style={{ position: 'absolute', left: `${-l}in`, top: `${-t}in`, width: `${w}in`, height: `${h}in`, maxWidth: 'none' }} />}
                  {opts.grid > 0 && Array.from({ length: opts.grid + 1 }, (_, g) => <i key={g} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(g * w) / opts.grid - l}in`, borderLeft: '1px solid #59c' }} />)}
                  {opts.grid > 0 && Array.from({ length: Math.floor((h * opts.grid) / w) + 1 }, (_, g) => <i key={`r${g}`} style={{ position: 'absolute', left: 0, right: 0, top: `${(g * w) / opts.grid - t}in`, borderTop: '1px solid #59c' }} />)}
                </div>
                <p><span className="bar" /> 1 inch &nbsp; {work.subject.primaryName}, no. {work.n} &nbsp; {inches(w)} × {inches(h)}{pages > 1 && ` · column ${x + 1} of ${nx}, row ${y + 1} of ${ny}, overlap ½"`} · {work.license}</p>
              </div>
            );
          })}
        </div>, document.body)}
    </section>
  );
}
