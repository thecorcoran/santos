import { byId } from '../lib/data';
import { href } from '../lib/router';
import { Thumb, Title } from '../components/ui';

const S = {
  lyon: ['A Century of Retablos, exhibition notes', 'https://tfaoi.org/aa/7aa/7aa877.htm'],
  tesoros: ['Tesoros de Devoción, New Mexico History Museum', 'https://tesoros.nmhistorymuseum.org/collection.html'],
  market: ['Arlene Cisneros Sena, Traditional Spanish Market', 'https://traditionalspanishmarket.org/market_artists/arlene-cisneros-sena/'],
  goler: ['Master santeros conserve 1830s works, Southwest Contemporary', 'https://southwestcontemporary.com/master-santeros-conserve-1830s-works/'],
  moifa: ['Fresquís relief retablo, Museum of International Folk Art', 'https://collection.internationalfolkart.org/objects/23779/retablo'],
  trees: ['What are santos bultos?, Treenotes', 'https://treenotes.blogspot.com/2008/01/what-are-santos-bultos.html?m=1'],
  tepapa: ['Santos, Te Papa collections', 'https://collections.tepapa.govt.nz/category/313698'],
  hyper: ['Bultos at the Dallas Museum of Art, Hyperallergic', 'https://hyperallergic.com/bultos-the-wooden-sculptures-that-offer-heavenly-help'],
  ortega: ['Bulto by José Benito Ortega, American Folk Art Museum', 'https://collection.folkartmuseum.org/objects/1913/bulto'],
  pasa: ['A bulto deconstructed, Pasatiempo', 'https://www.pressreader.com/usa/pasatiempo/20190726/282093458337945'],
  giff: ['Interview with Gloria Fraser Giffords', 'https://law-journals-books.vlex.com/vid/tin-fraser-giffords-retablos-revealing-54417475'],
  nmsu: ['Mexican tin retablos at New Mexico State University', 'https://tfaoi.org/aa/1aa/1aa55.htm'],
  peru: ['Peruvian retablo, Wikipedia', 'https://en.wikipedia.org/wiki/Peruvian_retablo'],
  ocean: ['Retablos: a Peruvian tradition, Ocean State Media', 'https://www.oceanstatemedia.org/arts-entertainment/retablos-a-peruvian-tradition-and-treasure?p=44'],
  nic: ['The art of the retablo in Peru’s Andes', 'https://www.yahoo.com/lifestyle/articles/peru-andes-centuries-old-art-170000819.html'],
};
const GUIDES = [
  { id: 'panel', title: 'Painted panel', sub: 'New Mexican retablo', works: [2, 38, 186, 131], browse: { form: 'panel' }, steps: [
    ['Board', 'Pine, usually ponderosa. Originals were hand-adzed, so a faintly uneven face is right. A half-round lunette on top and a loop of cord through a hole are both period.', ['lyon', 'moifa']],
    ['Knots', 'Glue a patch of cloth over any large knot before the ground goes on. Santeros did the same.', ['lyon']],
    ['Ground', 'Yeso: baked gypsum in animal-hide glue, or in wheat paste. Brush on thin coats and smooth the last one. It should read as warm white.', ['lyon', 'tesoros']],
    ['Drawing', 'Look at the outline view of several pieces. A dark contour is drawn once and with confidence, then filled. The figure faces you, and hands and head run large.', []],
    ['Color', 'Water-based paint, thin enough that the gesso glows through. Documented colors: iron oxides for yellow and orange, indigo for blue, cochineal for red and magenta, walnut and micaceous clay for brown, soot for black.', ['market', 'lyon']],
    ['Varnish', 'Piñon sap thinned with grain alcohol. It ambers with age, which is why old grounds look honey-colored. Keep alcohol varnish well away from flame.', ['lyon', 'goler']],
  ] },
  { id: 'bulto', title: 'Bulto', sub: 'Figure in the round', works: [125, 228, 122, 127], browse: { form: 'bulto' }, steps: [
    ['Wood', 'Cottonwood root first: light, easy to carve, and slow to split. Aspen and pine were also used, and are easier to find.', ['trees', 'tesoros']],
    ['Parts', 'Some are one block. Others are carved in sections and pegged, or joined with strips of cloth or leather. Arms and attributes are the usual separate pieces.', ['tepapa', 'hyper']],
    ['Skirts', 'For a wide skirt, study the hollow-frame figures: a light frame, covered in cloth, then stiffened with many coats of gesso.', ['pasa']],
    ['Gesso as modeling', 'Gesso can do more than seal. José Benito Ortega built up features with it instead of carving them.', ['ortega']],
    ['Paint and base', 'Paint as for a panel. Nearly every bulto here stands on a plain block or stepped plinth. Compare the side views before you settle the depth.', []],
  ] },
  { id: 'tin', title: 'Painted tin', sub: 'Mexican lámina', works: [6, 39, 35, 64], browse: { form: 'tin' }, steps: [
    ['Sheet', 'Work to the old sizes. Tinplate was cut to 14 × 20 inches, then halved to 10 × 14, and halved again to 7 × 10. Most are 7 × 10.', ['giff']],
    ['Prepare', 'Degrease and lightly scuff the metal, and deburr the edges; cut tin is sharp. Today a metal primer is the safe choice under oil.', []],
    ['Paint', 'Oil, worked from flat background to figure to fine line. These came from workshops repeating the same images, so copying a composition closely is true to the tradition.', ['nmsu']],
    ['Frame', 'Tin frames with fan corners and painted glass or paper panels finish the piece.', []],
  ] },
  { id: 'box', title: 'Ayacucho box', sub: 'Peruvian retablo', works: [109, 106, 112, 265], browse: { form: 'box' }, steps: [
    ['Box', 'A shallow cabinet with a gable and two hinged doors. One Ayacucho family working today uses cedar.', ['ocean', 'peru']],
    ['Paste', 'Boiled, mashed potato kneaded with gypsum powder until it models like dough. Other makers use ground stone with potato starch and cactus gum.', ['peru', 'nic']],
    ['Figures', 'Model them one at a time, let them dry fully, then paint before setting them in rows on the shelves.', ['nic']],
    ['Doors', 'White ground, red edges, and large mirrored flowers in a few strong colors. The classic San Marcos box has two levels: saints above, daily life below.', ['peru']],
  ] },
];

export default function Making() {
  return (
    <>
      <Title lead="Four kinds of santo and the order of work for each. Traditional materials come from the linked sources. Notes without a source are advice from looking closely at this collection.">How they are made</Title>
      <nav className="flex flex-wrap gap-2 mb-8" aria-label="Guides">{GUIDES.map((g) => <button key={g.id} type="button" className="chip" onClick={() => document.getElementById(g.id)?.scrollIntoView({ behavior: 'smooth' })}>{g.title}</button>)}</nav>
      {GUIDES.map((g) => (
        <section key={g.id} id={g.id} className="scroll-mt-24 border-t border-sand pt-7 pb-10 grid lg:grid-cols-[20rem_1fr] gap-x-12 gap-y-6">
          <div>
            <h2 className="font-display text-4xl font-semibold leading-none">{g.title}</h2><p className="text-umber mt-1.5 text-[16px]">{g.sub}</p>
            <div className="mt-4 grid grid-cols-4 lg:grid-cols-2 gap-2">{g.works.map((n) => { const w = byId.get(`art-${String(n).padStart(3, '0')}`); return <a key={n} href={href(`piece/${n}`)} aria-label={w.subject.primaryName}><Thumb work={w} className="w-full aspect-[4/5] object-contain bg-linen rounded border border-sand hover:border-terracotta p-1" /></a>; })}</div>
            <a className="btn mt-4" href={href('', g.browse)}>See them all</a>
          </div>
          <ol className="space-y-5 max-w-2xl">
            {g.steps.map(([h, text, src]) => (
              <li key={h}><h3 className="font-display text-2xl font-semibold leading-tight">{h}</h3><p className="mt-1 text-[16px] leading-relaxed">{text}</p>
                {src.length > 0 && <p className="mt-1 text-[13px] text-umber">{src.map((k, i) => <span key={k}>{i > 0 && ' · '}<a className="link" href={S[k][1]} target="_blank" rel="noopener noreferrer">{S[k][0]}</a></span>)}</p>}</li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
