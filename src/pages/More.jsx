import { SUBJECTS } from '../lib/data';
import { Title } from '../components/ui';

const MOIFA = 'https://collection.internationalfolkart.org';
const NMSU = 'https://www.artworkarchive.com/profile/university-art-museum-at-new-mexico-state-university/collection/retablo';
/** The museum titles most santos in Spanish, so search with the short Spanish name. */
const TERM = { 'our-lady-of-guadalupe': 'Guadalupe', 'sacred-heart': 'Sagrado Corazón', 'jesus-nazareno': 'Jesús Nazareno', 'santo-nino-de-atocha': 'Niño de Atocha', 'christ-crucified': 'Crucifixion', 'our-lady-of-sorrows': 'Dolores', 'our-lady-of-mount-carmel': 'Carmen', 'our-lady-of-refuge': 'Refugio', 'our-lady-of-solitude': 'Soledad', 'our-lady-of-the-rosary': 'Rosario', 'holy-trinity': 'Trinidad', 'holy-family': 'Holy Family', 'immaculate-conception': 'Immaculate Conception', 'santa-veronica': 'Veronica', 'san-ignacio': 'San Ignacio', 'santo-domingo': 'Santo Domingo', 'san-rafael': 'San Rafael' };
export const spanish = (s) => TERM[s.id] || (s.alternateNames || []).filter((n) => /^(San|Santa|Santo|Santiago|Nuestra|La |El |Cristo|Nacimiento|Ánimas)/.test(n)).sort((a, b) => a.length - b.length)[0] || s.primaryName;
export const moifaSearch = (s) => `${MOIFA}/search/${encodeURIComponent(spanish(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''))}/objects/images`;

const PLACES = [
  { name: 'New Mexico State University Art Museum', what: 'Mexican retablos on tin', size: 'Over 2,200', href: NMSU,
    text: 'The largest collection of its kind in the United States, with photographs, titles and sizes. It pages through 50 at a time and has its own search box.', use: 'Study freely. For high-resolution images, the page explains how to ask the curator.' },
  { name: 'Museum of International Folk Art, Santa Fe', what: 'New Mexican retablos and bultos', size: '423 results for “retablo”', href: `${MOIFA}/search/retablo/objects/images`,
    text: 'The best place for panels by Fresquís, Molleno and the Aragóns. Many records give the board size, wood and pigments, with notes on how the piece was built.', use: 'Study freely. Check the museum’s rights page before republishing an image.' },
  { name: 'National Museum of American History', what: 'New Mexican and Puerto Rican santos', size: 'Teodoro Vidal gift and others', href: 'https://www.si.edu/spotlight/teodoro-vidal-collection-of-puerto-rican-history',
    text: 'Puerto Rican santos de palo are small, frontal and simply cut, which makes them good first carvings.', use: 'Many Smithsonian images are CC0. Each record says.' },
  { name: 'Index of American Design, National Gallery of Art', what: '1930s watercolors of New Mexican santos', size: 'The source of most plates here', href: 'https://www.nga.gov/artworks/index-american-design',
    text: 'The records often give the size of the original object. Those sizes are now shown on the pieces here.', use: 'Open access: free to copy, print and publish.' },
];

export default function More() {
  const list = SUBJECTS.filter((s) => !['devotional-saints', 'altar-screens', 'mexican-exvoto', 'ayacucho-folk', 'marian-devotion', 'angels', 'virgin-of-quito', 'virgin-of-the-apocalypse'].includes(s.id));
  return (
    <>
      <Title lead="These museums have put thousands of santos online. Their photographs mostly can’t be copied into this site, but you can work from them.">More retablos to study</Title>
      <ul className="max-w-3xl">
        {PLACES.map((p) => (
          <li key={p.name} className="border-t border-sand py-6">
            <h2 className="font-display text-[1.7rem] font-semibold leading-tight"><a className="link" href={p.href} target="_blank" rel="noopener noreferrer">{p.name}</a></h2>
            <p className="mt-1 text-[15px] text-umber">{p.what}. {p.size}.</p>
            <p className="mt-2 text-[16px] leading-relaxed">{p.text}</p><p className="mt-1 text-[14px] text-umber">{p.use}</p>
          </li>
        ))}
      </ul>
      <section className="mt-6 border-t border-sand pt-6">
        <h2 className="font-display text-3xl font-semibold">Search the Santa Fe museum by saint</h2>
        <div className="mt-4 flex flex-wrap gap-2">{list.map((s) => <a key={s.id} className="chip" href={moifaSearch(s)} target="_blank" rel="noopener noreferrer">{s.primaryName}</a>)}</div>
      </section>
    </>
  );
}
