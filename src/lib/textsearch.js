/** Plain text search that ignores accents and case, for long passages. */
const plain = (s) => s.replace(/\[\^\d+\]/g, '').replace(/\*/g, '');
const fold = (s) => Array.from(s, (c) => c.normalize('NFD')[0].toLowerCase()).join('');

/** "exact phrase" in quotes stays together; other words must all appear, each at the start of a word. */
export function terms(q) {
  const out = [];
  for (const m of fold(q).matchAll(/["“”]([^"“”]+)["“”]?|([^\s"“”]+)/g)) {
    const t = (m[1] || m[2]).trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (t.length > 1) out.push(t);
  }
  return [...new Set(out)];
}
const re = (list) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...list].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gu');
export const matches = (text, list) => { const f = fold(plain(text)); return list.every((t) => re([t]).test(f)); };
/** Split a run of text into [piece, isHit]. */
export function marks(text, list) {
  if (!list.length) return [[text, false]];
  const out = [], chars = Array.from(text), f = fold(text);
  if (Array.from(f).length !== chars.length) return [[text, false]];
  let at = 0;
  for (const m of f.matchAll(re(list))) {
    if (m.index > at) out.push([text.slice(at, m.index), false]);
    out.push([text.slice(m.index, m.index + m[0].length), true]);
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push([text.slice(at), false]);
  return out;
}
