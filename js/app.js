/* Drawing and controls. Calm by design: nothing blinks or pulses, the camera moves slowly, changes fade. */
(() => {
'use strict';
const $ = s => document.querySelector(s), F = window.Family, NOW = F.NOW;
const COL = [[.95,.70,.36],[.93,.50,.52],[.36,.78,.70],[.50,.66,.98],[.98,.95,.86],[.90,.86,.76],[.62,.66,.74]];
const css = c => `rgb(${COL[c].map(v => Math.round(v * 255)).join()})`, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = t => t * t * (3 - 2 * t);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HIST = [[1695,1697,'Great famine'],[1713,1721,'Great Wrath'],[1808,1809,'Finnish War'],[1866,1868,'Famine'],[1917,1918,'Independence, civil war'],[1939,1945,'Wars']];

let D = null, me, rel, lay, geo, view = 'roots', sel = null, hover = null, hideLiving = false, tour = null, Y0, Y1, year, playing = false, finnish = false;
let spread, proj, lives, links, beads, guides = {}, dirty = true;
const renderer = new THREE.WebGLRenderer({canvas: $('#gl'), antialias: true, alpha: true}); renderer.setClearColor(0, 0);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x141d30, 1, 1000); const cam = new THREE.PerspectiveCamera(42, 1, 1, 4000);
const U = {uM: {value: 1}, uS: {value: 1}, uYear: {value: 3000}, uRes: {value: new THREE.Vector2()}, uDpr: {value: 1}, uPx: {value: 1}, uFront: {value: 0}, uFar: {value: 600}, uDim: {value: 1}, uThin: {value: 1}, uMove: {value: 0}};

/* ---------- camera: a goal, and a slow glide towards it ---------- */
const C = {x: 0, y: 0, z: 0, d: 300, a: .6, e: .35}, T = {...C};
function camera(dt) {
  if ($('#c-turn').checked && !drag) T.a += dt * .035;
  const k = calm ? 1 : 1 - Math.exp(-dt * (drag ? 9 : 2.1)); let m = 0;
  const cap = calm || drag ? 1e9 : dt, lim = {a: .28 * cap, e: .2 * cap, d: C.d * .45 * cap, x: C.d * .3 * cap, y: C.d * .3 * cap, z: C.d * .3 * cap}; let v = 0;   // a speed limit, so nothing rushes past
  for (const q in C) { const d = T[q] - C[q], s = clamp(d * k, -lim[q], lim[q]); C[q] += s; m = Math.max(m, Math.abs(d)); v = Math.max(v, Math.abs(s) / Math.max(dt, .001) / (q === 'a' || q === 'e' ? .16 : C.d * .2)); }
  const go = clamp(v, 0, 1), dv = go - U.uMove.value; U.uMove.value += Math.abs(dv) < .004 ? dv : dv * (1 - Math.exp(-dt * 3)); if (dv) m = Math.max(m, .01);   // background threads dim while the view travels
  const ce = Math.cos(C.e); cam.position.set(C.x + Math.sin(C.a) * ce * C.d, C.y + Math.sin(C.e) * C.d, C.z + Math.cos(C.a) * ce * C.d); cam.lookAt(C.x, C.y, C.z);
  cam.updateMatrixWorld(); U.uFar.value = C.d; scene.fog.near = C.d * .9; scene.fog.far = C.d * 2.3; return m > .002;
}
let shiftX = 0; function sideways(dt) {   // slide the picture over when the card is open, so the person is not hidden behind it
  const g = $('#card').hidden || innerWidth < 820 ? 0 : 165, d = g - shiftX; if (Math.abs(d) < .2 && shiftX === g) return false; shiftX = Math.abs(d) < .2 ? g : shiftX + d * (calm ? 1 : 1 - Math.exp(-dt * 2.5));
  cam.setViewOffset(innerWidth, innerHeight, shiftX, 0, innerWidth, innerHeight); return true; }
const turnTo = a => { while (a - T.a > Math.PI) a -= 2 * Math.PI; while (a - T.a < -Math.PI) a += 2 * Math.PI; T.a = a; };

/* ---------- where a person is in a given view and year ---------- */
const hy = y => (y - Y0) * .36;
function at(p, y, v, o) {
  if (v === 'roots') {                  // threads lean outward going down and wind slowly around the centre, like the strands of a root
    const r = p.rr + clamp((p.b + p.e) / 2 - y, -45, 45) * .07 * Math.min(1, p.depth < 0 ? 0 : p.depth / 3), a = p.ra + (Y1 - y) * .0032;
    o[0] = Math.cos(a) * r; o[1] = hy(y); o[2] = Math.sin(a) * r; }
  else if (v === 'loom') { o[0] = (p.lx - lay.n / 2) * Math.max(.7, Math.min(1.6, 400 / lay.n)); o[1] = hy(y); o[2] = 0; }
  else {
    const s = p.stays; if (!s.length) { o[0] = spread.cx; o[1] = hy(y); o[2] = spread.cz; return o; }
    let i = 0; while (i < s.length && s[i].y <= y) i++;
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i)], t = b.y > a.y ? ss(clamp((y - a.y) / (b.y - a.y), 0, 1)) : 0, A = proj(a.h.la, a.h.lo), B = proj(b.h.la, b.h.lo);
    o[0] = A[0] + (B[0] - A[0]) * t + p.ox; o[1] = hy(y); o[2] = A[1] + (B[1] - A[1]) * t + p.oz;
  }
  return o;
}
const placed = p => p.stays.length > 0; let floor = 0;

/* ---------- ribbons: camera-facing threads that never get thinner than a pixel or so ---------- */
const VS = `
attribute vec3 aA,aAt,aB,aBt,aCol;attribute vec4 aI;attribute vec4 aS;uniform float uM,uS,uDpr,uPx,uThin;uniform vec2 uRes;
varying vec3 vC;varying float vY,vK,vU,vF;varying float vD,vW;
void main(){vec3 p=mix(aA,aB,uM),q=mix(aAt,aBt,uM);vec4 c=projectionMatrix*viewMatrix*vec4(p,1.),n=projectionMatrix*viewMatrix*vec4(q,1.);
vec2 d=(n.xy/max(n.w,.01)-c.xy/max(c.w,.01))*uRes;float l=length(d);d=l>.0001?d/l:vec2(0.,1.);
float st=mix(aS.x,aS.y,uS);float want=uThin*aI.z*2.*uPx/max(c.w,.1)*(st>1.?1.+(st-1.)*.7:1.);float mn=(3.2+1.4*uThin)*uDpr;float w=clamp(want,mn,44.*uDpr);vW=clamp(want/mn,.38,1.);
c.xy+=vec2(-d.y,d.x)*aI.w*w/uRes*c.w;gl_Position=c;
vC=aCol;vY=aI.x;vK=aI.y*mix(aS.z,aS.w,uM);vU=aI.w;vF=st;vD=c.w;}`;
const FS = `
precision highp float;uniform float uYear,uFront,uFar,uDim,uMove;varying vec3 vC;varying float vY,vK,vU,vF;varying float vD,vW;
void main(){float g=smoothstep(uYear+1.,uYear-1.5,vY);float r=abs(vU);float core=1.-smoothstep(.12,.62,r),halo=pow(1.-r,2.)*.38;
float tip=uFront*exp(-max(uYear-vY,0.)/7.);float old=1.-uFront*.45*(1.-exp(-max(uYear-vY,0.)/60.));
float fog=mix(1.,.38,smoothstep(uFar*.9,uFar*2.1,vD));
float quiet=vF>1.2?1.:(1.-.8*uMove)*smoothstep(uFar*.3,uFar*.75,vD);
float a=(core*.86+halo)*vW*g*vK*min(vF,1.)*fog*old*uDim*quiet;vec3 c=mix(vC,vec3(1.,.97,.88),clamp(core*(.12+tip*.7+max(vF-1.,0.)*.35),0.,.85));
gl_FragColor=vec4(c*a,a*.72);}`;
function material() {
  return new THREE.ShaderMaterial({uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor});
}
/* items: {n, col, w, year(t), solid(t), pos(t, view, out), show(view), who} */
function ribbons(items) {
  const V = items.reduce((s, o) => s + o.n * 2, 0), g = new THREE.BufferGeometry(), a = {}, at_ = (n, s) => { a[n] = new Float32Array(V * s); g.setAttribute(n, new THREE.BufferAttribute(a[n], s).setUsage(THREE.DynamicDrawUsage)); };
  for (const n of ['aA', 'aAt', 'aB', 'aBt', 'aCol']) at_(n, 3); at_('aI', 4); at_('aS', 4);
  g.setAttribute('position', g.attributes.aA); const ix = []; let v = 0;
  for (const o of items) { o.v = v;
    for (let i = 0; i < o.n; i++) { const t = i / (o.n - 1), c = COL[o.col]; for (const s of [-1, 1]) { a.aCol.set(c, v * 3); a.aI.set([o.year(t), o.solid(t), o.w, s], v * 4); a.aS.set([1, 1, 1, 1], v * 4); v++; } 
      if (i) ix.push(v - 4, v - 3, v - 2, v - 3, v - 1, v - 2); } }
  g.setIndex(ix); const mesh = new THREE.Mesh(g, material()); mesh.frustumCulled = false; scene.add(mesh);
  const R = {mesh, items, a, g,
    move(view) {                        // what is on screen now becomes A, the new view becomes B
      const m = U.uM.value; for (const [x, y] of [['aA', 'aB'], ['aAt', 'aBt']]) for (let i = 0; i < a[x].length; i++) a[x][i] += (a[y][i] - a[x][i]) * m;
      const o3 = [0, 0, 0], q3 = [0, 0, 0];
      for (const o of items) { const sh = o.show(view) ? 1 : 0;
        for (let i = 0; i < o.n; i++) { const t = i / (o.n - 1), e = .4 / (o.n - 1), k = o.v + i * 2; o.pos(t, view, o3); o.pos(Math.min(1, t + e), view, q3);
          if (i === o.n - 1) { o.pos(1 - e, view, q3); for (let j = 0; j < 3; j++) q3[j] = 2 * o3[j] - q3[j]; }
          for (const w of [k, k + 1]) { a.aB.set(o3, w * 3); a.aBt.set(q3, w * 3); a.aS[w * 4 + 2] = a.aS[w * 4 + 2] + (a.aS[w * 4 + 3] - a.aS[w * 4 + 2]) * m; a.aS[w * 4 + 3] = sh; } } }
      for (const n of ['aA', 'aAt', 'aB', 'aBt', 'aS']) g.attributes[n].needsUpdate = true; },
    mark(f) { const m = U.uS.value; for (const o of items) { const s = f(o); for (let i = 0; i < o.n * 2; i++) { const k = (o.v + i) * 4; a.aS[k] += (a.aS[k + 1] - a.aS[k]) * m; a.aS[k + 1] = s; } } g.attributes.aS.needsUpdate = true; }};
  return R;
}
function drop(o) { if (o) { scene.remove(o); o.traverse(x => { x.geometry?.dispose(); x.material?.dispose(); }); } }

/* a small light at every birth whose year is in the file */
function lights(P) {
  const g = new THREE.BufferGeometry(), n = P.length, A = new Float32Array(n * 3), B = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n * 4).fill(1), y = new Float32Array(n);
  P.forEach((p, i) => { c.set(COL[p.branch], i * 3); y[i] = p.b; });
  for (const [k, a, z] of [['aA', A, 3], ['aB', B, 3], ['aCol', c, 3], ['aS', s, 4], ['aY', y, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, z)); g.setAttribute('position', g.attributes.aA);
  const m = material(); m.vertexShader = `attribute vec3 aA,aB,aCol;attribute vec4 aS;attribute float aY;uniform float uM,uS,uDpr,uPx,uYear,uFar,uDim,uThin,uMove;varying vec3 vC;varying float vA;
void main(){vec4 c=projectionMatrix*viewMatrix*vec4(mix(aA,aB,uM),1.);gl_Position=c;float st=mix(aS.x,aS.y,uS);gl_PointSize=clamp(5.2*uThin*uPx/max(c.w,.1),6.*uDpr,46.*uDpr);vC=aCol;vA=uDim*(st>1.2?1.:(1.-.8*uMove)*smoothstep(uFar*.3,uFar*.75,c.w))*min(st,1.)*mix(aS.z,aS.w,uM)*smoothstep(aY-1.,aY+1.5,uYear)*mix(1.,.4,smoothstep(uFar*.9,uFar*2.1,c.w));}`;
  m.fragmentShader = `precision highp float;varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=((1.-smoothstep(.2,.42,r))+.4*pow(max(1.-r,0.),2.))*vA;gl_FragColor=vec4(mix(vC,vec3(1.,.98,.92),.55*(1.-smoothstep(.1,.5,r)))*a,a*.75);}`;
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; scene.add(mesh);
  return {mesh, move(v) { const m = U.uM.value, o = [0, 0, 0]; for (let i = 0; i < A.length; i++) A[i] += (B[i] - A[i]) * m; P.forEach((p, i) => { B.set(at(p, p.b, v, o), i * 3); s[i * 4 + 2] += (s[i * 4 + 3] - s[i * 4 + 2]) * m; s[i * 4 + 3] = v !== 'land' || placed(p) ? 1 : 0; }); for (const k of ['aA', 'aB', 'aS']) g.attributes[k].needsUpdate = true; },
    mark(f) { const m = U.uS.value; P.forEach((p, i) => { s[i * 4] += (s[i * 4 + 1] - s[i * 4]) * m; s[i * 4 + 1] = f({who: [p]}); }); g.attributes.aS.needsUpdate = true; }};
}

function weave() {
  const thin = clamp(Math.sqrt(300 / D.P.length), .5, 1); U.uThin.value = thin;
  drop(lives?.mesh); drop(links?.mesh); drop(beads?.mesh);
  lives = ribbons(D.P.map(p => ({who: [p], n: 26, col: p.branch, w: p === me ? 1.5 : 1.05, year: t => p.b + (p.e - p.b) * t,
    solid: t => { const y = p.b + (p.e - p.b) * t; return y >= p.s1 - .5 && y <= p.s2 + .5 ? 1 : .2; },
    pos: (t, v, o) => at(p, p.b + (p.e - p.b) * t, v, o), show: v => v !== 'land' || placed(p)})));
  const L = [], a = [0, 0, 0], b = [0, 0, 0];
  for (const c of D.P) for (const p of c.parents) { const h = clamp(c.b - p.b, 1, 10), y0 = c.b - h;
    L.push({who: [c, p], kin: 1, n: 18, col: c.branch >= 4 ? p.branch : c.branch, w: .55, year: t => y0 + h * t, solid: () => .62,
      pos: (t, v, o) => { at(p, y0 + h * t, v, a); at(c, c.b, v, b); const s = ss(t); o[0] = a[0] + (b[0] - a[0]) * s; o[1] = a[1]; o[2] = a[2] + (b[2] - a[2]) * s; return o; }, show: v => v !== 'land' || (placed(c) && placed(p))}); }
  const done = new Set(); for (const f of D.F) if (f.sp.length === 2) { const [p, q] = f.sp, k = [p.i, q.i].sort().join(); if (done.has(k)) continue; done.add(k);
    const m = f.events.find(e => e.tag === 'MARR' && e.date) || [...p.events, ...q.events].find(e => e.tag === 'MARR' && e.date), y = m ? m.date.y : f.ch.length ? Math.min(...f.ch.map(c => c.b)) - 1 : Math.max(p.b, q.b) + 24;
    L.push({who: [p, q], n: 14, col: 6, w: .34, year: () => y, solid: () => m ? .6 : .22, pos: (t, v, o) => { at(p, y, v, a); at(q, y, v, b); for (let j = 0; j < 3; j++) o[j] = a[j] + (b[j] - a[j]) * t; o[1] += Math.sin(t * Math.PI) * Math.min(4, Math.hypot(a[0] - b[0], a[2] - b[2]) * .12); return o; }, show: v => v !== 'land' || (placed(p) && placed(q))}); }
  links = ribbons(L); beads = lights(D.P.filter(p => p.birth));
}

/* ---------- map and year guides ---------- */
function setLand() {
  const sp = geo.spots, w = sp.length ? sp : [{la: 60.5, lo: 25, who: new Set([0])}], med = k => { const a = w.flatMap(s => Array(s.who.size).fill(s[k])).sort((x, y) => x - y); return a[a.length >> 1]; };
  // centre between the two busiest areas, so that the first view holds the family
  let la0 = med('la'), lo0 = med('lo'); const far = w.find(s => Math.abs(s.la - la0) + Math.abs(s.lo - lo0) > 2 && Math.abs(s.lo - lo0) < 14); if (far) { la0 = (la0 + far.la) / 2; lo0 = (lo0 + far.lo) / 2; }
  const r = Math.PI / 180, s0 = Math.sin(la0 * r), c0 = Math.cos(la0 * r);
  proj = (la, lo) => { const s = Math.sin(la * r), c = Math.cos(la * r), dl = (lo - lo0) * r, k = clamp(s0 * s + c0 * c * Math.cos(dl), -1, 1), d = Math.acos(k) * 6371;
    if (d < .01) return [0, 0]; const q = 500 * Math.asinh(d / 500) * .42, x = c * Math.sin(dl), y = c0 * s - s0 * c * Math.cos(dl), h = Math.hypot(x, y) || 1; return [x / h * q, -y / h * q]; };
  const cnt = new Map(); for (const p of D.P.slice().sort((a, b) => a.b - b.b)) { const h = p.stays[0]?.h; if (!h) { p.ox = p.oz = 0; continue; } const k = h.la + ',' + h.lo, i = cnt.get(k) || 0; cnt.set(k, i + 1); const R = Math.sqrt(i) * 1.15, a = i * 2.39996; p.ox = Math.cos(a) * R; p.oz = Math.sin(a) * R; }
  spread = {cx: 0, cz: 0}; floor = Math.floor((D.P.filter(placed).reduce((m, p) => Math.min(m, p.b), Y1) - 5) / 10) * 10;
}
function lineSet(pts, color, op) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color, transparent: true, opacity: 0, depthWrite: false, depthTest: false})); m.userData.op = op; m.renderOrder = -1; m.frustumCulled = false; return m; }
function buildGuides() {
  for (const k in guides) drop(guides[k]); guides = {};
  const coast = [], bord = []; for (const [b, ...c] of WORLD) { let q = null; for (let i = 0; i < c.length; i += 2) { const p = proj(c[i + 1], c[i]); if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 160) (b ? bord : coast).push(q[0], 0, q[1], p[0], 0, p[1]); q = p; } }
  const map = o => { const g = new THREE.Group(); g.add(lineSet(coast, 0x9db4d8, .5 * o), lineSet(bord, 0x9db4d8, .2 * o)); return g; };
  guides.land = map(1);
  const ring = [], loom = [], W = lay.n / 2 * Math.max(.7, Math.min(1.6, 400 / lay.n)) + 8;
  for (let y = Math.ceil(Y0 / 100) * 100; y <= Y1; y += 100) { const R = lay.maxR + 8; for (let i = 0; i < 128; i++) for (const j of [i, i + 1]) ring.push(Math.cos(j / 64 * Math.PI) * R, hy(y), Math.sin(j / 64 * Math.PI) * R); loom.push(-W, hy(y), 0, W, hy(y), 0); }
  guides.roots = lineSet(ring, 0x9db4d8, .17); guides.loom = lineSet(loom, 0x9db4d8, .2); guides.W = null; delete guides.W; guides.roots.userData.R = lay.maxR + 8; guides.loom.userData.R = W;
  for (const k in guides) scene.add(guides[k]);
}
function fadeGuides(dt) {
  let mv = false;
  for (const k in guides) { const on = k === view; let any = 0;
    guides[k].traverse(o => { if (!o.material) return; const g = o.userData.op * (on ? 1 : 0), d = g - o.material.opacity; o.material.opacity += Math.abs(d) < .002 ? d : d * (1 - Math.exp(-dt * 2.5)); if (Math.abs(d) > .002) mv = true; any = Math.max(any, o.material.opacity); }); guides[k].visible = any > .003; }
  if (guides.land) guides.land.position.y = hy(floor); return mv;
}

/* ---------- views ---------- */
const HINT = {roots: 'You are at the centre. Each step outward is one family step away, and lower means longer ago.', loom: 'The same threads laid flat, father’s side to the left and mother’s to the right.', land: ''};
function home(v = view) {
  const mid = hy((Y0 + Y1) / 2), asp = Math.min(1.7, innerWidth / innerHeight);
  if (v === 'roots') Object.assign(T, {x: 0, y: mid * .86, z: 0, d: Math.max(lay.maxR * 2.9, (Y1 - Y0) * .36 * 1.95) * (1.6 / Math.max(asp, .7)), e: .3});
  if (v === 'loom') { Object.assign(T, {x: 0, y: mid * .9, z: 0, d: Math.max(guides.loom.userData.R * 2.45 * 1.6 / asp, (Y1 - Y0) * .36 * 1.7), e: .04}); turnTo(0); }
  if (v === 'land') { Object.assign(T, {x: 0, y: hy(floor + (Y1 - floor) * .4), z: 0, d: 365 * (1.6 / Math.max(asp, .7)), e: .36}); turnTo(.25); }
}
function setView(v) {
  view = v; for (const b of $('#views').children) b.setAttribute('aria-pressed', b.dataset.v === v);
  lives.move(v); links.move(v); beads.move(v); U.uM.value = calm ? 1 : 0; morph = U.uM.value; if (calm) U.uDim.value = 1;
  const off = D.P.filter(p => !placed(p)).length; $('#hint').textContent = v === 'land' ? `Threads stand where people lived and rise through time. Villages are drawn at their parish. ${off} people have no usable place in the file and are left out here.` : HINT[v];
  sel ? focus(sel) : home(v); dirty = true;
}
let morph = 1, mark = 1;
function focus(p) { const o = at(p, (p.b + p.e) / 2, view, [0, 0, 0]); if (view === 'land' && !placed(p)) return home();
  Object.assign(T, {x: o[0], y: o[1], z: o[2], d: view === 'loom' ? 95 : 105, e: view === 'loom' ? .06 : .24}); if (view === 'roots' && p.depth > 0) turnTo(Math.atan2(o[0], o[2])); if (view === 'loom') turnTo(0); dirty = true; }

let hot = new Set();
function highlight() {
  hot = new Set(tour ? tour.line : sel ? F.pathBetween(sel) : []); const on = hot.size > 0, seq = [...hot], next = (a, b) => Math.abs(seq.indexOf(a) - seq.indexOf(b)) === 1;
  lives.mark(o => !on ? 1 : o.who[0] === (tour ? tour.line[tour.i] : sel) ? 2 : hot.has(o.who[0]) ? 1.45 : .2);
  links.mark(o => !on ? 1 : hot.has(o.who[0]) && hot.has(o.who[1]) && next(o.who[0], o.who[1]) ? 1.6 : .16);
  beads.mark(o => !on ? 1 : hot.has(o.who[0]) ? 1.3 : .16);
  U.uS.value = calm ? 1 : 0; mark = U.uS.value; dirty = true;
}
function select(p, fly = true) { sel = p; if (tour && !tour.line.includes(p)) tour = null; if (tour) tour.i = tour.line.indexOf(p); highlight(); card(); if (p && fly) focus(p); }

/* ---------- words ---------- */
const masked = p => hideLiving && p.living, nm = p => masked(p) ? 'Living person' : p.name;
const span = p => masked(p) ? '' : !p.birth && !p.death && p.adult ? `active ${p.adult}–${p.adultTo}` : (p.birth ? (p.birth.exact ? '' : '~') + p.birth.y : '?') + '–' + (p.death ? (p.death.exact ? '' : '~') + p.death.y : p.living ? '' : '?');
const who = p => `<button class="p" data-p="${p.i}">${esc(nm(p))} <small>${span(p)}</small></button>`;
function card(html) {
  const c = $('#card'); if (html) { c.innerHTML = `<button class="x" aria-label="Close">×</button>` + html; c.hidden = false; c.scrollTop = 0; return; }
  if (!sel) { c.hidden = true; return; } const p = sel; let h = `<h2>${esc(nm(p))}</h2><p class="rel">${esc(p.relText)}</p>`;
  if (tour) h += `<p class="unk">Step ${tour.i} of ${tour.line.length - 1} back in time</p>`;
  if (masked(p)) h += '<p>Details are hidden for living people.</p>';
  else { const evs = [...p.events, ...p.fams.flatMap(f => f.events)].map((e, i) => ({...e, i})).sort((a, b) => (a.date?.y ?? (a.tag === 'BIRT' ? 0 : 9999)) - (b.date?.y ?? (b.tag === 'BIRT' ? 0 : 9999)) || a.i - b.i), seen = new Set(); h += '<dl>';
    if (!p.birth) h += '<dt>Born</dt><dd class="unk">not in the file</dd>';
    for (const e of evs) { if (!e.date && !e.place && !e.text) continue; const t = [e.date?.text, e.place, e.text].filter(Boolean).join(', '), k = e.label + t; if (seen.has(k)) continue; seen.add(k); h += `<dt>${esc(e.label)}</dt><dd>${esc(t)}</dd>`; }
    if (!p.death && !p.living) h += '<dt>Died</dt><dd class="unk">not in the file</dd>'; if (p.married) h += `<dt>Married name</dt><dd>${esc(p.married)}</dd>`; if (p.alias.length) h += `<dt>Also written</dt><dd>${esc(p.alias.slice(0, 6).join('; '))}</dd>`; if (p.from) h += `<dt>Source</dt><dd>${esc(p.from)}</dd>`; h += '</dl>';
    for (const d of p.diff) h += `<p class="unk">The files disagree: ${esc(d)}</p>`;
    for (const n of p.notes) h += n.length > 260 ? `<details><summary>${esc(n.slice(0, 120))}…</summary><p class="note">${esc(n)}</p></details>` : `<p class="note">${esc(n)}</p>`; }
  for (const [t, a] of [['Parents', p.parents], ['Partners', p.spouses], ['Children', p.children]]) if (a.length) h += `<h3>${t}</h3>` + a.map(who).join('');
  h += '<div class="row">'; if (tour) h += `<button data-a="prev">Back</button><button data-a="next">Further back</button><button data-a="stop">End the walk</button>`; else if (p !== me) h += `<button data-a="line">Walk from the centre to here</button><button data-a="center">Put at the centre</button>`; h += '</div>';
  card(h);
}
function walk(line, i = 0) { tour = {line, i}; setYear(Y1); select(line[i]); }
const plist = a => '<ul>' + a.join('') + '</ul>';
function showFacts() { sel = null; tour = null; highlight(); card('<h2>What the file says</h2>' + plist(F.facts(D.P, me).filter(f => !f.p || !masked(f.p)).map(f => `<li><h3>${esc(f.h)}</h3>${esc(f.t)}${f.p ? who(f.p) : ''}</li>`))); }
function showChecks() { sel = null; tour = null; highlight(); const c = F.checks(D.P).filter(x => !masked(x.p)), w = {missing: 'not found', ambiguous: 'several places have this name, so it is not drawn', spelling: 'read as '};
  card('<h2>Things to check</h2><p class="unk">Dates and places that do not fit together. Often a typing slip, sometimes two people joined as one.</p>' + (c.length ? plist(c.map(x => `<li>${who(x.p)}${esc(x.t)}</li>`)) : '<p>No clashing dates found.</p>') + (D.apart.length ? '<h3>The files disagree about a parent</h3>' + plist(D.apart.map(t => `<li>${esc(t)}</li>`)) : '')
    + (geo.odd.length ? `<h3>Places</h3><details><summary>${geo.odd.length} place names to look at</summary>` + plist(geo.odd.map(o => `<li>${esc(o.r)}<br><span class="unk">${w[o.why]}${o.why === 'spelling' ? esc(o.to) : ''}</span></li>`)) + '</details>' : '')); }

/* ---------- time ---------- */
let alive = [];
function setYear(y) { year = clamp(y, Y0, Y1); U.uYear.value = year >= Y1 ? 3000 : year; $('#yr').value = Math.round(year); $('#year').textContent = Math.round(year); if (year >= Y1) playing = false; $('#play').textContent = playing ? 'Pause' : 'Grow'; drawTime(); dirty = true; }
function drawTime() {
  const c = $('#tl'), w = c.clientWidth, h = c.clientHeight, r = Math.min(2, devicePixelRatio); if (!w) return; if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const X = y => (y - Y0) / (Y1 - Y0) * w, B = h - 20, top = Math.max(...alive), H = B - 22; g.font = '11px "Segoe UI",system-ui,sans-serif';
  const area = (to, f) => { g.beginPath(); g.moveTo(0, B); for (let y = Y0; y <= to; y++) g.lineTo(X(y), B - alive[y - Y0] / top * H); g.lineTo(X(to), B); g.fillStyle = f; g.fill(); };
  if (finnish) { let e = -99; for (const [a, b, t] of HIST) { if (b < Y0 || a > Y1) continue; g.fillStyle = 'rgba(240,198,116,.16)'; g.fillRect(X(a), 14, Math.max(2, X(b) - X(a)), B - 14); g.fillStyle = '#c9b98f'; const m = g.measureText(t).width, x = clamp(X((a + b) / 2) - m / 2, 0, w - m); if (x > e) { g.fillText(t, x, 10); e = x + m + 8; } } }
  area(Y1, 'rgba(160,178,210,.22)'); area(Math.floor(year), 'rgba(215,222,236,.55)');
  g.fillStyle = '#8b93a3'; for (let y = Math.ceil(Y0 / 50) * 50; y <= Y1; y += 50) g.fillText(y, clamp(X(y) - 12, 0, w - 26), h - 5);
  g.fillStyle = '#f0c674'; g.fillRect(clamp(X(year) - 1, 0, w - 2), 14, 2, B - 14); const n = alive[Math.floor(year) - Y0], t = `${n} known alive`; g.fillStyle = '#efe9dc'; const tw = g.measureText(t).width; g.fillText(t, X(year) + tw + 12 > w ? X(year) - tw - 8 : X(year) + 8, 26);
}

/* ---------- labels ---------- */
const ov = $('#over').getContext('2d'), v3 = new THREE.Vector3(), lab = new Map();
const scr = (x, y, z) => { v3.set(x, y, z).project(cam); return v3.z > 1 ? null : [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z]; };
function labels(dt) {
  const boxes = [], want = []; let mv = false; const o = [0, 0, 0]; ov.clearRect(0, 0, innerWidth, innerHeight); ov.lineJoin = 'round'; ov.strokeStyle = 'rgba(12,17,28,.9)'; ov.lineWidth = 3.5;
  const hits = b => boxes.some(a => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  for (const s of ['header', '#tools', '#card', '#time', '#legend']) { const r = $(s).getBoundingClientRect(); if (r.width) boxes.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); }
  const put = (k, t, x, y, font, col, pr) => want.push({k, t, x, y, font, col, pr});
  if (morph >= 1) {
    if (view === 'roots') { const R = guides.roots.userData.R; for (let y = Math.ceil(Y0 / 100) * 100; y <= Y1; y += 100) { const a = C.a - 1.45, q = scr(Math.sin(a) * R, hy(y), Math.cos(a) * R); if (q) put('y' + y, '' + y, q[0], q[1], '15px Georgia,serif', '#aab8d2', 2); } }
    if (view === 'loom') { const e = scr(0, 0, 0); for (let y = Math.ceil(Y0 / 100) * 100; y <= Y1; y += 100) { const q = scr(-guides.loom.userData.R, hy(y), 0); if (q) put('y' + y, '' + y, Math.max(34, q[0] - 24), q[1], '15px Georgia,serif', '#aab8d2', 2); } }
    if (view === 'land') { const y = floor; for (const s of geo.spots) { const p = proj(s.la, s.lo), q = scr(p[0], hy(y), p[1]); if (q) put('s' + s.name + s.la, s.name, q[0], q[1] + 16 + Math.min(14, Math.sqrt(s.who.size) * 1.5), '15px Georgia,serif', '#c3d2ee', 3 + s.who.size / 100); } }
    for (const p of D.P) { const main = p === (tour ? tour.line[tour.i] : sel), h = hot.has(p); if (hot.size && !h) continue; if (view === 'land' && !placed(p)) continue; if (p.b > year) continue;
      const y = main && year >= Y1 ? (p.b + p.e) / 2 : Math.min(p.e, year); at(p, y, view, o); const d = Math.hypot(o[0] - cam.position.x, o[1] - cam.position.y, o[2] - cam.position.z); const kin = p.depth >= 0 && p.depth <= 4 && rel.anc.has(p); if (!h && p !== hover && p !== me && !kin && d > 190) continue; const q = scr(...o); if (!q) continue;
      put(p.i, nm(p) + (h || d < 120 ? '  ' + span(p) : ''), q[0], q[1] - 9, (main ? '600 16px' : h || p === me ? '14px' : '12.5px') + ' "Segoe UI",system-ui,sans-serif', main ? '#fff6dd' : css(p.branch), main ? 99 : p === me ? 50 : h ? 40 : kin && d > 190 ? 2 - p.depth / 10 : 1 - d / 1000); }
  }
  const keep = new Set(); want.sort((a, b) => (b.pr + (lab.get(b.k)?.on ? .15 : 0)) - (a.pr + (lab.get(a.k)?.on ? .15 : 0)));   // a label already shown keeps its place
  let n = 0; for (const w of want) { ov.font = w.font; const m = ov.measureText(w.t).width, x = w.x - m / 2, b = [x - 4, w.y - 13, x + m + 4, w.y + 5]; if (b[2] < 0 || b[0] > innerWidth || b[3] < 0 || b[1] > innerHeight || hits(b) || n > 90) continue; boxes.push(b); n++; keep.add(w.k); const l = lab.get(w.k) || {a: 0}; Object.assign(l, w); lab.set(w.k, l); }
  for (const [k, l] of lab) { l.on = keep.has(k); const w = !l.on && want.find(q => q.k === k); if (w) { l.x = w.x; l.y = w.y; } const g = l.on ? 1 : 0; l.a += (g - l.a) * (calm ? 1 : 1 - Math.exp(-dt * 4)); if (Math.abs(g - l.a) > .01) mv = true; else l.a = g; if (!l.a) { lab.delete(k); continue; }
    ov.globalAlpha = l.a; ov.font = l.font; const m = ov.measureText(l.t).width; ov.strokeText(l.t, l.x - m / 2, l.y); ov.fillStyle = l.col; ov.fillText(l.t, l.x - m / 2, l.y); }
  ov.globalAlpha = 1; return mv;
}

/* ---------- pointer ---------- */
let drag = null; const pts = new Map(), gl = $('#gl');
function pick(mx, my) { if (morph < 1) return null; let best = null, bd = 12; const o = [0, 0, 0];
  for (const p of D.P) { if (p.b > year || (view === 'land' && !placed(p)) ) continue; let a = null; const N = view === 'land' ? 10 : view === 'roots' ? 5 : 1, e = Math.min(p.e, year);
    for (let i = 0; i <= N; i++) { at(p, p.b + (e - p.b) * i / N, view, o); const b = scr(...o); if (a && b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + dx * t - mx, a[1] + dy * t - my) + (hot.size && !hot.has(p) ? 4 : 0) + b[2] * 2 - 2; if (d < bd) { bd = d; best = p; } } a = b; } }
  return best; }
gl.addEventListener('pointerdown', e => { if (!D) return; gl.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = {x: e.clientX, y: e.clientY, m: 0, pan: e.button === 2 || e.shiftKey}; gl.classList.add('drag'); });
gl.addEventListener('pointermove', e => { if (!D) return;
  if (drag && pts.has(e.pointerId)) { const q = pts.get(e.pointerId), dx = e.clientX - q[0], dy = e.clientY - q[1];
    if (pts.size === 2) { const o = [...pts].find(x => x[0] !== e.pointerId)[1]; T.d = clamp(T.d * Math.hypot(q[0] - o[0], q[1] - o[1]) / Math.max(20, Math.hypot(e.clientX - o[0], e.clientY - o[1])), 12, 1800); shift(dx / 2, dy / 2); }
    else if (drag.pan || view === 'loom') shift(dx, dy); else { T.a -= dx * .0045; T.e = clamp(T.e + dy * .004, -.5, 1.5); }
    pts.set(e.pointerId, [e.clientX, e.clientY]); drag.m += Math.abs(dx) + Math.abs(dy); dirty = true; $('#tip').style.display = 'none'; return; }
  const p = pick(e.clientX, e.clientY), t = $('#tip'); if (p !== hover) { hover = p; dirty = true; gl.classList.toggle('on', !!p); if (p) t.innerHTML = `${esc(nm(p))}<small>${span(p)}</small><small>${esc(p.relText)}</small>`; t.style.display = p ? 'block' : 'none'; }
  if (p) { t.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; t.style.top = Math.min(innerHeight - 80, e.clientY + 14) + 'px'; } });
function shift(dx, dy) { const k = C.d * 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight; T.x -= Math.cos(C.a) * dx * k; T.z += Math.sin(C.a) * dx * k; if (view === 'land' && C.e > .5) { T.x -= Math.sin(C.a) * dy * k; T.z -= Math.cos(C.a) * dy * k; } else T.y += dy * k; }
const up = e => { if (drag && drag.m < 6 && e.type === 'pointerup' && pts.size === 1) { const p = pick(e.clientX, e.clientY); if (p) select(p); else if (sel || tour) { tour = null; select(null); } } pts.delete(e.pointerId); if (!pts.size) { drag = null; gl.classList.remove('drag'); } };
gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up); gl.addEventListener('contextmenu', e => e.preventDefault());
gl.addEventListener('pointerleave', () => { hover = null; $('#tip').style.display = 'none'; });
gl.addEventListener('wheel', e => { e.preventDefault(); if (D) { T.d = clamp(T.d * Math.exp(clamp(e.deltaY, -120, 120) * .0011), 12, 1800); dirty = true; } }, {passive: false});

$('#card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('x')) { tour = null; select(null); } else if (b.dataset.p) select(D.P[+b.dataset.p]);
  else ({prev: () => tour.i > 0 && select(tour.line[tour.i - 1]), next: () => tour.i < tour.line.length - 1 && select(tour.line[tour.i + 1]), stop: () => { tour = null; select(sel, false); }, line: () => walk(F.pathBetween(sel).reverse(), 0), center: () => center(sel)})[b.dataset.a]?.(); });
$('#views').addEventListener('click', e => e.target.dataset.v && e.target.dataset.v !== view && setView(e.target.dataset.v));
$('#b-line').onclick = () => walk(F.deepest(me)); $('#b-facts').onclick = showFacts; $('#b-check').onclick = showChecks;
$('#c-live').onchange = e => { hideLiving = e.target.checked; titles(); legend(); if (sel) card(); else $('#card').hidden = true; dirty = true; };
$('#play').onclick = () => { if (!playing && year >= Y1) setYear(Y0); playing = !playing; $('#play').textContent = playing ? 'Pause' : 'Grow'; };
$('#yr').oninput = e => { playing = false; setYear(+e.target.value); };
const search = () => { const q = F.norm($('#q').value).split(/\s+/).filter(Boolean), r = q.length ? D.P.filter(p => { const s = F.norm(`${nm(p)} ${masked(p) ? '' : p.married + ' ' + p.alias.join(' ')} ${span(p)}`); return q.every(w => s.includes(w)); }).slice(0, 14) : []; $('#hits').innerHTML = r.map(p => `<li><button data-p="${p.i}">${esc(nm(p))} ${span(p)}<small>${esc(p.relText)}</small></button></li>`).join('') || (q.length ? '<li><small>No one by that name</small></li>' : ''); };
$('#q').oninput = search; $('#q').onkeydown = e => { if (e.key === 'Enter') $('#hits button')?.click(); };
$('#hits').onclick = e => { const b = e.target.closest('button'); if (b) { select(D.P[+b.dataset.p]); $('#hits').innerHTML = ''; $('#q').value = ''; } };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !D) return; if (e.key === 'Escape') { tour = null; select(null); home(); } if (tour && e.key === 'ArrowRight') $('[data-a=next]')?.click(); if (tour && e.key === 'ArrowLeft') $('[data-a=prev]')?.click(); });

/* ---------- loading ---------- */
function legend() { $('#legend').innerHTML = rel.legend.map(l => `<div><i style="background:${css(l.c)}"></i>${esc(nm(l.p))}’s side</div>`).join('') + '<div><i style="background:rgba(200,205,215,.25)"></i>Not known from the file</div>'; }
function center(p) {
  me = p; rel = F.relate(D.P, me); lay = F.layout(D.P, rel.order); sel = null; tour = null; hot = new Set(); lab.clear();
  weave(); buildGuides(); legend(); U.uM.value = 1; for (const r of [lives, links, beads]) { r.move(view); r.move(view); } card(); setView(view); U.uM.value = morph = 1; U.uDim.value = 1; home(); 
  titles();
}
function titles() {
  const p = me, s = me.sur || me.given; $('#title').textContent = masked(p) || p.name === 'Living person' ? 'Family tree' : `${s} family`; document.title = $('#title').textContent;
  $('#sub').textContent = `${D.P.length} people, seen from ${nm(me)}`; 
}
function load(text) {
  const d = F.build(text); if (!d.P.length) throw Error('No people were found in that file. Is it a GEDCOM (.ged) file?');
  D = d; geo = F.places(D.P, window.MY_PLACES); finnish = geo.spots.slice(0, 5).some(s => s.la > 59.7 && s.la < 70.2 && s.lo > 20 && s.lo < 31.6);
  Y0 = Math.floor((D.P.reduce((m, p) => Math.min(m, p.b), 9999) - 5) / 10) * 10; Y1 = NOW; alive = Array(Y1 - Y0 + 1).fill(0);
  for (const p of D.P) for (let y = Math.max(Y0, Math.min(p.s1, 9999)); y <= Math.min(Y1, p.s2); y++) alive[y - Y0]++;
  $('#yr').min = Y0; $('#yr').max = Y1; setLand(); for (const e of ['#views', '#tools', '#legend', '#time']) $(e).hidden = false; $('#start').hidden = true;
  center(D.P.find(p => p.id === window.MY_ROOT) || D.P[0]); setYear(Y1); Object.assign(C, T); C.d *= 1.25; dirty = true;
}
const tryLoad = f => { try { f(); $('#err').textContent = ''; } catch (e) { console.error(e); $('#err').textContent = e.message; $('#start').hidden = false; } };
const read = async list => { const f = [...list]; if (!f.length) return; const t = await Promise.all(f.map(async x => ({name: x.name, text: F.decode(await x.arrayBuffer())}))); tryLoad(() => load(t.length > 1 ? Merge.merge(t).text : t[0].text)); };
$('#file').onchange = e => { read(e.target.files); e.target.value = ''; }; $('#s-open').onclick = $('#b-open').onclick = () => $('#file').click(); $('#s-sample').onclick = () => tryLoad(() => load(window.SAMPLE_GED));
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drop'); }); addEventListener('dragleave', () => document.body.classList.remove('drop'));
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drop'); read(e.dataTransfer.files); });

function size() { const r = Math.min(2, devicePixelRatio), w = innerWidth, h = innerHeight; renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, shiftX, 0, w, h); U.uRes.value.set(w * r, h * r); U.uDpr.value = r; U.uPx.value = h * r / (2 * Math.tan(cam.fov * Math.PI / 360)); const o = $('#over'); o.width = w * r; o.height = h * r; ov.setTransform(r, 0, 0, r, 0, 0); if (D) drawTime(); dirty = true; }
addEventListener('resize', size); size();
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!D) return;
  if (playing) setYear(year + dt * (Y1 - Y0) / 75);
  if (morph < 1) { morph = Math.min(1, morph + dt / 4.5); U.uM.value = ss(clamp((morph - .12) / .76, 0, 1)); U.uDim.value = 1 - .72 * ss(Math.min(1, morph / .2, (1 - morph) / .2));   // threads dim while they travel
    dirty = true; } if (mark < 1) { mark = Math.min(1, mark + dt / .9); U.uS.value = ss(mark); dirty = true; }
  const f = playing || year < Y1 ? 1 : 0, df = f - U.uFront.value; if (Math.abs(df) > .003) { U.uFront.value += df * (1 - Math.exp(-dt * 2)); dirty = true; }
  const s = sideways(dt), a = camera(dt) || s, b = fadeGuides(dt); if (a || b || dirty) { dirty = false; renderer.render(scene, cam); if (labels(dt)) dirty = true; }
}
requestAnimationFrame(frame);
if (window.MY_GED) tryLoad(() => load(window.MY_GED));
window.__lt = {setView, select, setYear, walk, showFacts, showChecks, center, get D() { return D; }, get me() { return me; }, get T() { return T; }, get C() { return C; }, F, pick, get year() { return year; }, get morph() { return morph; }, get sel() { return sel; }, get geo() { return geo; }};
})();
