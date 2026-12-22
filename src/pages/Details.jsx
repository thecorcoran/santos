import { FORMS, MOTIFS, MOTIF_GROUPS, PRIMARY } from '../lib/data';
import { href } from '../lib/router';
import { Thumb, Title } from '../components/ui';

// Clear examples chosen by eye; anything missing falls back to the first match.
const BEST = { skull: 1 + 137, 'hand-cross': 2, curtains: 176, 'rays': 175, lunette: 92, oval: 186, 'painted-border': 38, 'wavy-line': 140, 'dots-dashes': 251, flowers: 12, foliage: 94, arch: 151, columns: 223, oxen: 228, horse: 18, dragon: 142, crown: 246, heart: 144, staff: 172, 'jointed-arms': 161, 'banded-skirt': 122, 'cloth-body': 127, nicho: 128, 'large-cross': 225, base: 125, 'real-hair': 87, 'tin-frame': 64, lettering: 98, dove: 218, wings: 84, sword: 142, scales: 24, 'christ-child': 195, 'side-view': 196, mandorla: 155, stars: 155, 'raised-frame': 172, 'hanging-cord': 97, 'carved-extras': 218, clouds: 39, vases: 98 };

export default function Details() {
  return (
    <>
      <Title lead="A picture index of the parts santos are made from. Choose one to see every piece that has it, and how different hands solved the same problem.">Details to borrow</Title>
      {MOTIF_GROUPS.map((g) => (
        <section key={g.id} className="mb-11">
          <h2 className="font-display text-3xl font-semibold mb-4">{g.label}</h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-x-3 gap-y-5">
            {Object.values(MOTIFS).filter((m) => m.group === g.id).map((m) => {
              const works = PRIMARY.filter((w) => w.motifs.includes(m.id));
              if (!works.length) return null;
              const pic = works.find((w) => w.n === BEST[m.id]) || works.find((w) => FORMS[w.form].santo) || works[0];
              return <a key={m.id} href={href('', { motifs: m.id, form: works.some((w) => FORMS[w.form].santo) ? '' : 'all' })} className="group">
                <span className="block aspect-square rounded-lg overflow-hidden bg-linen border border-sand group-hover:border-terracotta"><Thumb work={pic} className="w-full h-full object-contain p-1" /></span>
                <span className="block mt-1.5 text-[14px] font-medium leading-tight group-hover:text-terracotta">{m.label}</span><span className="text-[13px] text-umber">{works.length}</span>
              </a>;
            })}
          </div>
        </section>
      ))}
    </>
  );
}
