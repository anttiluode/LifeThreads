/* Heights of the real Earth, in metres. A rough map of the whole world, and finer 30 degree squares near the family. */
(function (root) {
'use strict';
const G = {}, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = lo => ((lo + 180) % 360 + 360) % 360;
/* the squares that touch the ground within about 12 degrees of a point */
function squares(la, lo) { const s = new Set(), w = Math.min(60, 12 / Math.max(.2, Math.cos(la * Math.PI / 180))); for (const a of [-12, 0, 12]) for (const b of [-w, -w / 2, 0, w / 2, w]) s.add(Math.floor(wrap(lo + b) / 30) + '_' + clamp(Math.floor((90 - la - a) / 30), 0, 5)); return [...s]; }
const file = n => root.RELIEF?.[n] ? Promise.resolve() : root.MY_GED ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = 'data/relief/' + n + '.js'; s.onload = s.onerror = ok; document.head.append(s); });
async function read(n) { if (G[n]) return; await file(n); const b = root.RELIEF?.[n]; if (!b) return;
  const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'), w = c.width = i.width, h = c.height = i.height, x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let k = 0; k < o.length; k++) o[k] = (d[k * 4] / 255) ** 2 * 8900; G[n] = {w, h, o}; }
const prepare = (la, lo) => Promise.all(['world', ...squares(la, lo)].map(n => read(n).catch(() => {})));
function pick(g, x, y, round) { const x0 = Math.floor(x), y0 = clamp(Math.floor(y), 0, g.h - 1), y1 = Math.min(g.h - 1, y0 + 1), X = v => round ? (v + g.w) % g.w : clamp(v, 0, g.w - 1), a = X(x0), b = X(x0 + 1), u = x - x0, v = clamp(y - y0, 0, 1), o = g.o;
  return (o[y0 * g.w + a] * (1 - u) + o[y0 * g.w + b] * u) * (1 - v) + (o[y1 * g.w + a] * (1 - u) + o[y1 * g.w + b] * u) * v; }
function height(la, lo, rough) { const x = wrap(lo), y = 90 - la; if (!rough) { const i = Math.min(11, Math.floor(x / 30)), j = clamp(Math.floor(y / 30), 0, 5), g = G[i + '_' + j]; if (g) return pick(g, (x - i * 30) * 20, (y - j * 30) * 20); }
  return G.world ? pick(G.world, x * 4 - .5, y * 4 - .5, true) : 0; }
root.Relief = {prepare, height, squares}; if (typeof module !== 'undefined') module.exports = root.Relief;
})(typeof window !== 'undefined' ? window : globalThis);
