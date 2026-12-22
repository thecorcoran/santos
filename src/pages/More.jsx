import { SUBJECTS } from '../lib/data';
import { Title } from '../components/ui';

const MOIFA = 'https://collection.internationalfolkart.org';
const NMSU = 'https://www.artworkarchive.com/profile/university-art-museum-at-new-mexico-state-university/collection/retablo';
/** The museum titles most santos in Spanish, so search with the short Spanish name. */
const TERM = { 'our-lady-of-guadalupe': 'Guadalupe', 'sacred-heart': 'Sagrado Corazón', 'jesus-nazareno': 'Jesús Nazareno', 'santo-nino-de-atocha': 'Niño de Atocha', 'christ-crucified': 'Crucifixion', 'our-lady-of-sorrows': 'Dolores', 'our-lady-of-mount-carmel': 'Carmen', 'our-lady-of-refuge': 'Refugio', 'our-lady-of-solitude': 'Soledad', 'our-lady-of-the-rosary': 'Rosario', 'holy-trinity': 'Trinidad', 'holy-family': 'Holy Family', 'immaculate-conception': 'Immaculate Conception', 'santa-veronica': 'Veronica', 'san-ignacio': 'San Ignacio', 'santo-domingo': 'Santo Domingo', 'san-rafael': 'San Rafael' };
export const spanish = (s) => TERM[s.id] || (s.alternateNames || []).filter((n) => /^(San|Santa|Santo|Santiago|Nuestra|La |El |Cristo|Nacimiento|Ánimas)/.test(n)).sort((a, b) => a.length - b.length)[0] || s.primaryName;
export const moifaSearch = (s) => `${MOIFA}/search/${encodeURIComponent(spanish(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''))}/objects/images`;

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
  { name: 'Index of American Design, National Gallery of Art', what: '1930s watercolors of New Mexican santos', href: 'https://www.nga.gov/artworks/index-american-design',
    text: 'The source of most plates here. Its records often give the size of the original object, and those sizes are shown on the pieces in this site.' },
];
const STUDY = [
  { name: 'New Mexico State University Art Museum', what: 'Over 2,200 Mexican retablos', href: NMSU,
    text: 'The largest collection of its kind in the United States: 41 pages of photographs with titles, and sizes on many. It has its own search box. The page explains how to ask the curator for high-resolution images.' },
  { name: 'Museum of International Folk Art, Santa Fe', what: '423 results for “retablo”', href: `${MOIFA}/search/retablo/objects/images`,
    text: 'The best place for panels by Fresquís, Molleno and the Aragóns. Many records give the board size, wood and pigments, with notes on how the piece was built.' },
  { name: 'Harwood Museum of Art, Taos', what: 'Santos from about 1800 to today', href: 'https://harwood.emuseum.com/collections/3350/hispanic-traditions',
    text: 'Many came from Mabel Dodge Luhan and date from 1800 to 1850. Good for seeing the tradition carried into the present.' },
  { name: 'Princeton University Art Museum', what: 'Mexican ex-votos on metal', href: 'https://artmuseum.princeton.edu/art/collections/objects/134642',
    text: 'The Durand and Arias gift: twentieth-century thank-you paintings, with the inscriptions written out and translated.' },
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

export default function More() {
  const list = SUBJECTS.filter((s) => !['devotional-saints', 'altar-screens', 'mexican-exvoto', 'ayacucho-folk', 'marian-devotion', 'angels', 'virgin-of-quito', 'virgin-of-the-apocalypse'].includes(s.id));
  return (
    <>
      <Title lead="Eleven collections with thousands of santos online, sorted by what you may do with the pictures.">More retablos to study</Title>
      <h2 className="font-display text-3xl font-semibold mb-3">Free to download and copy</h2>
      <ul className="max-w-3xl mb-8">{FREE.map((p) => <Place key={p.name} p={p} />)}</ul>
      <h2 className="font-display text-3xl font-semibold">To study on their own sites</h2>
      <p className="mt-1 mb-3 max-w-2xl text-[16px] text-umber">These images can’t be copied into this site without permission, but you can work from them.</p>
      <ul className="max-w-3xl">{STUDY.map((p) => <Place key={p.name} p={p} />)}</ul>
      <section className="mt-6 border-t border-sand pt-6">
        <h2 className="font-display text-3xl font-semibold">Search the Santa Fe museum by saint</h2>
        <div className="mt-4 flex flex-wrap gap-2">{list.map((s) => <a key={s.id} className="chip" href={moifaSearch(s)} target="_blank" rel="noopener noreferrer">{s.primaryName}</a>)}</div>
      </section>
    </>
  );
}
