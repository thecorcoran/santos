import { PRIMARY } from '../lib/data';
import { href } from '../lib/router';
import { Title } from '../components/ui';

const records = PRIMARY.filter((w) => w.isPlate).length;
const H = ({ children }) => <h2 className="font-display text-[1.7rem] font-semibold leading-tight mt-9 mb-2">{children}</h2>;

export default function About() {
  return (
    <div className="max-w-2xl text-[17px] leading-relaxed">
      <Title>About this site</Title>
      <p>I’m Jon. I want to make retablos and santos myself, and I built this site to study how the old ones were made: the drawing, the colors, and the way a figure fills a board.</p>
      <p className="mt-4">It is a personal project, open to anyone who finds it useful. It is free, carries no advertising, and sells nothing.</p>
      <H>What you are looking at</H>
      <p>The site shows {PRIMARY.length} pieces. {PRIMARY.length - records} are photographs of the pieces themselves. The other {records} are drawings and prints of New Mexican santos made in the 1930s for the Index of American Design, and each one says so.</p>
      <p className="mt-4">Colonial paintings and devotional prints are kept apart from the santos. They are here because folk makers borrowed from them.</p>
      <H>What to trust</H>
      <p>Titles, makers and dates follow the museum or the photographer who published the picture. The saint named at the top of a page, the list of details, the colors and the outlines were worked out from the picture, with a computer’s help, and some will be wrong. “Probably” marks a saint identified only by what can be seen.</p>
      <p className="mt-4">For anything that matters, go to the original record. Every piece links back to its source.</p>
      <H>Pictures and credit</H>
      <p>The pictures are in the public domain, openly licensed, or offered by the museum for study. Each piece lists its collection, photographer where known, and terms. Check those terms before you use a picture for anything beyond your own study.</p>
      <p className="mt-4">If something is wrong, or you look after one of these pieces and would like its picture changed or removed, <a className="link" href={href('resources')}>the bottom of the Resources page</a> has a way to tell me.</p>
    </div>
  );
}
