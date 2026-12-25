import { PACHECO_SOURCES, SOURCES } from '../data/making-sources';
import { SUBJECTS, WORKS, byId } from '../lib/data';
import { href } from '../lib/router';
import { Thumb, Title } from '../components/ui';

const MOIFA = 'https://collection.internationalfolkart.org';
const NMSU = 'https://www.artworkarchive.com/profile/university-art-museum-at-new-mexico-state-university/collection/retablo';
/** The museum titles most santos in Spanish, so search with the short Spanish name. */
const TERM = { 'our-lady-of-guadalupe': 'Guadalupe', 'sacred-heart': 'Sagrado Corazón', 'jesus-nazareno': 'Jesús Nazareno', 'santo-nino-de-atocha': 'Niño de Atocha', 'christ-crucified': 'Crucifixion', 'our-lady-of-sorrows': 'Dolores', 'our-lady-of-mount-carmel': 'Carmen', 'our-lady-of-refuge': 'Refugio', 'our-lady-of-solitude': 'Soledad', 'our-lady-of-the-rosary': 'Rosario', 'holy-trinity': 'Trinidad', 'holy-family': 'Holy Family', 'immaculate-conception': 'Immaculate Conception', 'santa-veronica': 'Veronica', 'san-ignacio': 'San Ignacio', 'santo-domingo': 'Santo Domingo', 'san-rafael': 'San Rafael' };
const spanish = (s) => TERM[s.id] || (s.alternateNames || []).filter((n) => /^(San|Santa|Santo|Santiago|Nuestra|La |El |Cristo|Nacimiento|Ánimas)/.test(n)).sort((a, b) => a.length - b.length)[0] || s.primaryName;
const moifaSearch = (s) => `${MOIFA}/search/${encodeURIComponent(spanish(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''))}/objects/images`;

const FREE = [
  { name: 'Denver Art Museum', what: 'New Mexican retablos and bultos', href: 'https://www.denverartmuseum.org/en/search/collections',
    text: 'Look for the Open Access label on a record; those images can be downloaded. The New Mexican pieces began with Anne Evans’s 1936 gift.',
    start: [['Veronica’s Veil by Fresquís, 19½ × 14 in', 'https://www.denverartmuseum.org/en/object/1936.3'], ['Our Lady of Mount Carmel by Rafael Aragón, 29 × 10¾ in', 'https://www.denverartmuseum.org/en/object/1989.3a-c'], ['Saint Raphael, painted over gold leaf', 'https://www.denverartmuseum.org/en/object/2013.400']] },
  { name: 'Smithsonian American Art Museum', what: 'José Benito Ortega and the Puerto Rican santeros', href: 'https://americanart.si.edu/search/collections',
    text: 'Records marked “Free to use” can be copied. The Puerto Rican santos are small, frontal and simply cut, which makes them good first carvings.',
    start: [['Jesus of Nazareth by Ortega', 'https://americanart.si.edu/artwork/our-father-jesus-nazareth-19077'], ['Virgin Mary, attributed to Ortega', 'https://americanart.si.edu/artwork/virgin-mary-la-nuestra-senora-19078'], ['San José, 6¼ in. high', 'https://americanart.si.edu/artwork/san-jose-35461'], ['Santa Bárbara', 'https://americanart.si.edu/artwork/santa-barbara-35489']] },
  { name: 'Brooklyn Museum', what: 'New Mexican bultos and crucifixes', href: 'https://www.brooklynmuseum.org/opencollection/search',
    text: 'Records give the medium and full measurements, including depth. Check the rights line on each one; some ask only for credit.',
    start: [['Saint Joseph from Zia Pueblo, 25¼ in. high', 'https://www.brooklynmuseum.org/opencollection/objects/192'], ['Crucifix attributed to José Rafael Aragón', 'https://www.brooklynmuseum.org/opencollection/objects/1994']] },
  { name: 'The Metropolitan Museum of Art', what: 'Quito, Guatemalan and Mexican figures and paintings', href: 'https://www.metmuseum.org/art/collection/search?q=retablo&showOnly=openAccess',
    text: 'Strong on finely finished eighteenth-century figures: two Virgins of Quito, nativity sets and a Guatemalan Calvary.',
    start: [['Virgin of Quito, 25 in. high', 'https://www.metmuseum.org/art/collection/search/204325'], ['The Trinity on tin, 14 × 10 in', 'https://www.metmuseum.org/art/collection/search/232212']] },
  { name: 'Los Angeles County Museum of Art', what: 'Colonial Mexican paintings and Guatemalan carving', href: 'https://collections.lacma.org/',
    text: 'Search for a saint and turn on the public domain filter. Those images are large and free to use without restriction.',
    start: [['Saint Michael, Guatemalan carving in gilded wood', 'https://collections.lacma.org/object/271295'], ['Virgin of the Rosary, 11½ in. high', 'https://collections.lacma.org/object/138679']] },
  { name: 'Index of American Design, National Gallery of Art', what: '1930s watercolors of New Mexican santos', href: 'https://www.nga.gov/artworks/index-american-design',
    text: 'The source of most plates here. Its records often give the size of the original object, and those sizes are shown on the pieces in this site.' },
];
const STUDY = [
  { name: 'Philadelphia Museum of Art', what: 'Small Mexican saints on copper and tin', href: 'https://www.philamuseum.org/collection',
    text: 'Most came with Robert Lamborn’s collection in 1903. The museum offers its photographs for study, teaching and personal use, so ask it first before selling anything that uses them.' },
  { name: 'New Mexico State University Art Museum', what: 'More than 2,000 Mexican retablos', href: NMSU,
    text: 'The largest public collection of its kind in the United States, photographed and searchable online, with titles and many sizes. Five pieces, from photographs on Wikimedia Commons, are also here.' },
  { name: 'Museum of International Folk Art, Santa Fe', what: '423 results for “retablo”', href: `${MOIFA}/search/retablo/objects/images`,
    text: 'The best place for panels by Fresquís, Molleno and the Aragóns. Many records give the board size, wood and pigments, with notes on how the piece was built.' },
  { name: 'Harwood Museum of Art, Taos', what: 'Santos from about 1800 to today', href: 'https://harwood.emuseum.com/collections/3350/hispanic-traditions',
    text: 'Many came from Mabel Dodge Luhan and date from 1800 to 1850. Good for seeing the tradition carried into the present.' },
  { name: 'Princeton University Art Museum', what: 'Mexican ex-votos on metal', href: 'https://artmuseum.princeton.edu/art/exhibitions/3478',
    text: 'The Durand and Arias gift: about 57 thank-you paintings by Mexican migrants, with the inscriptions written out and translated. The four oldest are also here.' },
  { name: 'Andean boxes at the Museum of International Folk Art', what: 'Retablos, San Marcos boxes and portable altars from Peru and Bolivia', href: `${MOIFA}/search/retablo%20peru/objects/images`,
    text: 'The best group of Peruvian and Bolivian boxes found so far, including nineteenth-century portable altars and work by Joaquín López Antay.',
    start: [['Box with saints and villagers, about 1920, 11 in. high', 'https://collection.internationalfolkart.org/objects/21778/retablo-with-saints-and-villagers'], ['San Antonio, painted stone, 4¾ in. high', 'https://collection.internationalfolkart.org/objects/81426/san-antonio-portable-altar'], ['Santiago, painted stone', 'https://collection.internationalfolkart.org/objects/81427/santiago-portable-altar']] },
  { name: 'Museo de Artes y Tradiciones Populares, Lima', what: 'Catalog of more than seventy retablos', href: 'https://ira.pucp.edu.pe/wp-content/uploads/2024/04/Catalogo_Retablos_MATP_2024.pdf',
    text: 'A free PDF in Spanish, from the early saints’ boxes to work made now, with the order of the saints and what each level means.' },
  { name: 'Peyton Wright Gallery, Santa Fe', what: 'Archive of historic New Mexican pieces', href: 'https://peytonwright.com/historic/collections/historic-new-mexican/',
    text: 'A dealer’s archive with many named santeros side by side, useful for comparing hands. Attributions are the dealer’s.' },
  { name: 'PESSCA', what: 'Thousands of engravings matched to the paintings copied from them', href: 'https://artecolonial.pucp.edu.pe/',
    text: 'Colonial painters worked from European prints. Here you can find the print behind a composition and work from the same model they did.' },
];
const Place = ({ p }) => (
  <li className="border-t border-sand py-6">
    <h3 className="font-display text-[1.6rem] font-semibold leading-tight"><a className="link" href={p.href} target="_blank" rel="noopener noreferrer">{p.name}</a></h3>
    <p className="mt-1 text-[15px] text-umber">{p.what}</p>
    <p className="mt-2 text-[16px] leading-relaxed">{p.text}</p>
    {p.start && <p className="mt-2 text-[15px] leading-relaxed">Start with {p.start.map(([l, u], i) => <span key={u}>{i > 0 && '; '}<a className="link" href={u} target="_blank" rel="noopener noreferrer">{l}</a></span>)}.</p>}
  </li>
);

/** Every picture's origin, gathered by the museum or library that holds the piece. */
const HOUSES = [['Index of American Design', /^National Gallery/], ['New Mexico State University Art Museum', /New Mexico State/], ['Metropolitan Museum', /Metropolitan Museum/], ['Smithsonian', /Smithsonian|National Museum of American History/], ['Denver Art Museum', /Denver/], ['Cleveland Museum of Art', /Cleveland/], ['Minneapolis Institute of Art', /Minneapolis/], ['Barnes Foundation', /Barnes/], ['Brooklyn Museum', /Brooklyn/], ['El Paso Museum of Art', /El Paso/], ['Wellcome Collection', /Wellcome/], ['Los Angeles County Museum of Art', /LACMA|Los Angeles/], ['Philadelphia Museum of Art', /Philadelphia/], ['Princeton University Art Museum', /Princeton/], ['National Museum in Szczecin', /Szczecin/], ['Walters Art Museum', /Walters/]];
const CC = (l) => { const m = l.match(/^CC (BY(?:-SA)?) (\d\.\d)$/); return m && `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/`; };
const house = (w) => HOUSES.find(([, re]) => re.test(w.sourceName))?.[0] || 'Other collections and photographers';
const credits = Object.entries(WORKS.reduce((o, w) => { (o[house(w)] ||= []).push(w); return o; }, {})).sort(([a, x], [b, y]) => (a.startsWith('Other') ? 1 : 0) - (b.startsWith('Other') ? 1 : 0) || y.length - x.length);
const Out = ({ to, children }) => <a className="link" href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
const H2 = ({ children, id }) => <h2 id={id} className="font-display text-3xl font-semibold mb-3">{children}</h2>;

export default function Resources({ piece }) {
  const one = piece && byId.get(`art-${String(piece).padStart(3, '0')}`);
  const list = SUBJECTS.filter((s) => !['devotional-saints', 'altar-screens', 'mexican-exvoto', 'ayacucho-folk', 'marian-devotion', 'angels', 'virgin-of-quito', 'virgin-of-the-apocalypse'].includes(s.id));
  return (
    <>
      <Title lead="Everything on this page leads to other websites: larger collections, reading, and the record behind each picture here.">Resources</Title>
      {one && (
        <section className="panel max-w-3xl mb-10 flex gap-4">
          <a href={href(`piece/${one.n}`)} className="shrink-0"><Thumb work={one} eager className="w-24 h-28 object-contain" /></a>
          <div className="min-w-0"><h2 className="h2">{one.subject.primaryName}, no. {one.n}</h2>
            <p className="mt-1 text-[15px]">{one.citation}</p>
            <p className="mt-2 text-[15px]"><Out to={one.sourceUrl}>Open the original record</Out> · {one.license}</p></div>
        </section>
      )}
      <H2>Collections free to download and copy</H2>
      <ul className="max-w-3xl mb-8">{FREE.map((p) => <Place key={p.name} p={p} />)}</ul>
      <H2>Collections to study on their own sites</H2>
      <p className="-mt-2 mb-3 max-w-2xl text-[16px] text-umber">Most of these images can’t be copied into this site without permission, but you can work from them.</p>
      <ul className="max-w-3xl mb-8">{STUDY.map((p) => <Place key={p.name} p={p} />)}</ul>
      <H2>Search the Santa Fe folk art museum by saint</H2>
      <div className="mb-12 flex flex-wrap gap-2">{list.map((s) => <a key={s.id} className="chip" href={moifaSearch(s)} target="_blank" rel="noopener noreferrer">{s.primaryName}</a>)}</div>
      <H2>Reading on how they are made</H2>
      <ul className="max-w-3xl mb-12 space-y-2 text-[16px]">{[...Object.values(SOURCES), ...PACHECO_SOURCES].map(([label, to]) => <li key={to}><Out to={to}>{label}</Out></li>)}</ul>
      <H2>Where every picture came from</H2>
      <div className="max-w-3xl">
        {credits.map(([name, works]) => (
          <details key={name} className="border-t border-sand py-3">
            <summary className="cursor-pointer text-[17px] py-1"><span className="font-medium">{name}</span> <span className="text-umber tabular-nums">{works.length}</span></summary>
            <ul className="mt-2 mb-3 space-y-1.5 text-[14px]">{works.map((w) => <li key={w.id}><span className="text-umber tabular-nums">No. {w.n}</span> <Out to={w.sourceUrl}>{w.title}</Out>{w.photo && `, photo by ${w.photo}`} · {CC(w.license) ? <Out to={CC(w.license)}>{w.license}</Out> : w.license}</li>)}</ul>
          </details>
        ))}
      </div>
      <div id="corrections" className="mt-12"><H2>Corrections</H2>
        <p className="max-w-2xl text-[16px] leading-relaxed">If a saint is misnamed, a credit is wrong, or you look after one of these pieces and want its picture changed or removed, please <Out to="https://github.com/thecorcoran/santos/issues/new">send a note</Out>. Give the piece’s number and it will be fixed.</p></div>
    </>
  );
}
