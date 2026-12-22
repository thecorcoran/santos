import { useEffect, useLayoutEffect, useState } from 'react';

function parse() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: Object.fromEntries(new URLSearchParams(qs)), key: raw };
}
export function href(path, params = {}) {
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const qs = new URLSearchParams(clean).toString().replace(/%2C/g, ',');
  return `#/${path}${qs ? `?${qs}` : ''}`;
}
export function go(to, replace = false) {
  if (!replace) { window.location.hash = to; return; }
  window.history.replaceState(null, '', to);
  window.dispatchEvent(new Event('hashchange'));
}
const scrolls = new Map();
let current = null;
let target = null;
export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    current = parse().key;
    let back = false;
    const onPop = () => { back = true; };
    const onScroll = () => scrolls.set(current, window.scrollY);
    const onHash = () => {
      const next = parse();
      const samePage = next.key.split('?')[0] === (current || '').split('?')[0];
      const y = scrolls.get(next.key) || 0;
      if (!samePage) target = back ? y : 0;
      current = next.key;
      setRoute(next);
      back = false;
    };
    // Clicking a link sets this first, so only true back/forward restores scroll.
    const onClick = () => setTimeout(() => { back = false; }, 0);
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('click', onClick, true);
    };
  }, []);
  // Scroll once the new page is in place.
  useLayoutEffect(() => { if (target !== null) { window.scrollTo(0, target); target = null; } }, [route]);
  return route;
}
