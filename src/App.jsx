import { useEffect } from 'react';
import { byId, subjectById } from './lib/data';
import { href, useRoute } from './lib/router';
import { useStore } from './lib/store';
import Find from './pages/Find';
import Piece from './pages/Piece';
import { Subject, Subjects } from './pages/Subjects';
import Details from './pages/Details';
import Making from './pages/Making';
import Pacheco from './pages/Pacheco';
import Resources from './pages/Resources';
import Bench from './pages/Bench';
import About from './pages/About';

const NAV = [['', 'Find'], ['saints', 'Saints'], ['details', 'Details'], ['making', 'Making'], ['bench', 'Workbench'], ['resources', 'Resources'], ['about', 'About']];

export default function App() {
  const { parts, params } = useRoute();
  const { bench } = useStore();
  const [page = '', arg] = parts;
  const tab = page === 'saint' ? 'saints' : page === 'piece' ? '' : page === 'more' ? 'resources' : page === 'pacheco' ? 'making' : page;
  useEffect(() => {
    const name = page === 'piece' ? byId.get(`art-${String(arg).padStart(3, '0')}`)?.subject.primaryName : page === 'saint' ? subjectById.get(arg)?.primaryName : page === 'pacheco' ? 'Pacheco, 1649' : NAV.find((n) => n[0] === page && page)?.[1];
    document.title = `${name ? `${name} · ` : ''}Santos & Retablos`;
  }, [page, arg]);
  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus(); }} className="sr-only focus:not-sr-only">Skip to content</a>
      <header className="no-print sticky top-0 z-30 bg-parchment border-b border-sand">
        <div className="max-w-[88rem] mx-auto px-4 sm:px-8 lg:flex items-center justify-between">
          <a href={href('')} className="hidden lg:block font-display text-[26px] font-bold leading-none py-4">Santos &amp; Retablos</a>
          <nav aria-label="Main" className="flex justify-between lg:justify-end lg:gap-7 -mx-1.5">
            {NAV.map(([p, label]) => <a key={p} href={href(p)} aria-current={tab === p ? 'page' : undefined} className={`px-0.5 sm:px-1 py-4 text-[12px] min-[350px]:text-[12.5px] min-[380px]:text-[13.5px] sm:text-[15px] font-medium border-b-[3px] -mb-px ${tab === p ? 'border-terracotta text-terracotta' : 'border-transparent hover:text-terracotta'}`}>{p === 'bench' ? <><span className="sm:hidden">Bench</span><span className="hidden sm:inline">{label}</span></> : label}{p === 'bench' && bench.length > 0 && <span className="ml-1 tabular-nums">({bench.length})</span>}</a>)}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 w-full max-w-[88rem] mx-auto px-4 sm:px-8 py-6 sm:py-9 outline-none">
        {page === '' && <Find params={params} />}
        {page === 'piece' && <Piece key={arg} id={arg} />}
        {page === 'saints' && <Subjects />}
        {page === 'saint' && <Subject id={arg} />}
        {page === 'details' && <Details />}
        {page === 'making' && <Making />}
        {page === 'pacheco' && <Pacheco params={params} />}
        {tab === 'resources' && <Resources piece={params.piece} />}
        {page === 'about' && <About />}
        {page === 'bench' && <Bench shared={arg} />}
        {!['', 'piece', 'saints', 'saint', 'details', 'making', 'pacheco', 'more', 'resources', 'bench', 'about'].includes(page) && <p className="py-20 text-center">That page does not exist. <a className="link" href={href('')}>Find a santo</a></p>}
      </main>
      <footer className="no-print border-t border-sand mt-10 py-6 text-[13px] text-umber">
        <div className="max-w-[88rem] mx-auto px-4 sm:px-8 flex flex-wrap justify-between gap-2">
          <p>A personal study collection. Free, with no advertising. <a className="link" href={href('about')}>About this site</a></p>
          <p title={__BUILD_COMMIT__}>Updated {new Date(__BUILD_TIME__).toLocaleDateString('en-US', { dateStyle: 'medium' })}</p>
        </div>
      </footer>
    </div>
  );
}
