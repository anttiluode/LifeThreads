/* Drawing and controls. Calm by design: nothing blinks or pulses, the camera moves slowly, changes fade. */
(() => {
'use strict';
const $ = s => document.querySelector(s), F = window.Family, Pl = window.Places, Wd = window.Words, t = Wd.t, NOW = F.NOW;
const COL = [[.95,.70,.36],[.93,.50,.52],[.36,.78,.70],[.50,.66,.98],[.98,.95,.86],[.90,.86,.76],[.62,.66,.74]];
const css = c => `rgb(${COL[c].map(v => Math.round(v * 255)).join()})`, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = t => t * t * (3 - 2 * t);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = n => n.toLocaleString(Wd.lang);

let D = null, me, rel, lay, geo, view = 'roots', sel = null, hover = null, hideLiving = false, tour = null, Y0, Y1, year, playing = false, hist = {events: [], none: []}, hs = .36, panel = null;
let ground = null, midLa = 30, midLo = 0, lives, links, beads, guides = {}, dirty = true;
const renderer = new THREE.WebGLRenderer({canvas: $('#gl'), antialias: true, alpha: true}); renderer.setClearColor(0, 0);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x141d30, 1, 1000); const cam = new THREE.PerspectiveCamera(42, 1, 1, 4000);
const U = {uM: {value: 1}, uS: {value: 1}, uYear: {value: 3000}, uRes: {value: new THREE.Vector2()}, uDpr: {value: 1}, uPx: {value: 1}, uFront: {value: 0}, uFar: {value: 600}, uDim: {value: 1}, uThin: {value: 1}, uMove: {value: 0}, uSoft: {value: 1}};

/* ---------- camera: a goal, and a slow glide towards it ---------- */
const C = {x: 0, y: 0, z: 0, d: 300, a: .6, e: .35}, T = {...C};
let tilt = 0; const up3 = new THREE.Vector3(), off3 = new THREE.Vector3(), Y3 = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
function camera(dt) {
  if ($('#c-turn').checked && !drag) T.a += dt * .035; compass();
  const k = calm ? 1 : 1 - Math.exp(-dt * (drag ? 9 : 2.1)); let m = 0;
  const cap = calm || drag ? 1e9 : dt, lim = {a: .28 * cap, e: .2 * cap, d: C.d * .45 * cap, x: C.d * .3 * cap, y: C.d * .3 * cap, z: C.d * .3 * cap}; let v = 0;   // a speed limit, so nothing rushes past
  for (const q in C) { const d = T[q] - C[q], s = clamp(d * k, -lim[q], lim[q]); C[q] += s; m = Math.max(m, Math.abs(d)); v = Math.max(v, Math.abs(s) / Math.max(dt, .001) / (q === 'a' || q === 'e' ? .16 : C.d * .2)); }
  const go = clamp(v, 0, 1), dv = go - U.uMove.value; U.uMove.value += Math.abs(dv) < .004 ? dv : dv * (1 - Math.exp(-dt * 3)); if (dv) m = Math.max(m, .01);   // background threads dim while the view travels
  const ce = Math.cos(C.e); const gw = view === 'land' ? 1 : 0; tilt += Math.abs(gw - tilt) < .003 ? gw - tilt : (gw - tilt) * (calm ? 1 : k); if (tilt !== gw) m = 1;
  up3.set(C.x, C.y - EA.land.y, C.z); if (view === 'land' && D) { const l = up3.length(), lo = EA.land.R + 1; if (l < lo) { up3.multiplyScalar(lo / l); C.x = up3.x; C.y = up3.y + EA.land.y; C.z = up3.z; } }   // glide over the ground, not through it
  up3.normalize().multiplyScalar(tilt); up3.y += 1 - tilt; up3.normalize(); turnBasis(); off3.set(Math.sin(C.a) * ce, Math.sin(C.e), Math.cos(C.a) * ce).multiplyScalar(C.d).applyQuaternion(turn); cam.up.copy(up3); cam.position.set(C.x, C.y, C.z).add(off3); cam.lookAt(C.x, C.y, C.z);
  cam.updateMatrixWorld(); U.uFar.value = C.d; scene.fog.near = C.d * .9; scene.fog.far = C.d * 2.3; return m > .002;
}
let shiftX = 0, shiftY = 0; function sideways(dt) {   // slide the picture over when the card is open, so the person is not hidden behind it
  const g = $('#card').hidden || innerWidth < 820 ? 0 : 165, d = g - shiftX, gy = view === 'globe' && !sel ? -innerHeight * .13 : 0, dy = gy - shiftY; if (Math.abs(d) < .2 && shiftX === g && Math.abs(dy) < .2 && shiftY === gy) return false; shiftY = Math.abs(dy) < .2 ? gy : shiftY + dy * (calm ? 1 : 1 - Math.exp(-dt * 2.5)); shiftX = Math.abs(d) < .2 ? g : shiftX + d * (calm ? 1 : 1 - Math.exp(-dt * 2.5));
  cam.setViewOffset(innerWidth, innerHeight, shiftX, shiftY, innerWidth, innerHeight); return true; }
/* north stays up on the land: the camera's own directions are east, up and south at the place it looks at */
const S3 = new THREE.Vector3(), E3 = new THREE.Vector3(), M4 = new THREE.Matrix4();
function turnBasis() { S3.set(-ax[1] * tilt, -ay[1] * tilt, -az[1] * tilt); S3.z += 1 - tilt; S3.addScaledVector(up3, -S3.dot(up3)); if (S3.lengthSq() < 1e-6) { turn.setFromUnitVectors(Y3, up3); return; } S3.normalize(); E3.crossVectors(up3, S3); turn.setFromRotationMatrix(M4.makeBasis(E3, up3, S3)); }
const above = () => { const on = T.e < 1.3, r = Math.hypot(T.x, T.y - EA.land.y, T.z), q = (EA.land.R + 6) / r; if (on) { T.x *= q; T.z *= q; T.y = (T.y - EA.land.y) * q + EA.land.y; } T.e = on ? 1.5 : .42; turnTo(0); dirty = true; };
let needle = ''; function compass() { const show = view === 'land' && !!D, a = Math.round(C.a * 180 / Math.PI), k = show + '|' + a + '|' + (T.e > 1.3); if (k === needle) return; needle = k; $('#north').hidden = !show; $('#needle').style.transform = `rotate(${a}deg)`; $('#b-above').setAttribute('aria-pressed', T.e > 1.3); }
const turnTo = a => { while (a - T.a > Math.PI) a -= 2 * Math.PI; while (a - T.a < -Math.PI) a += 2 * Math.PI; T.a = a; };

/* ---------- where a person is in a given view and year ---------- */
const hy = y => (y - Y0) * hs, GR = 100, rad = Math.PI / 180, dir = (la, lo) => { const c = Math.cos(la * rad); return [c * Math.sin(lo * rad), Math.sin(la * rad), c * Math.cos(lo * rad)]; };
/* the Earth, drawn twice: whole (globe), and large and close with the family's middle on top (land). R radius, k height of a year, s step between neighbours, x how many times taller mountains are than in reality */
const EA = {globe: {R: GR, k: .2, s: .0024, x: 18, y: 0}, land: {R: 2000, k: .36, s: 1 / 2000, x: 12, y: -2000}}; let ax = [1, 0, 0], ay = [0, 1, 0], az = [0, 0, 1];
const put3 = (x, y, z, r, v, o) => { if (v === 'land') { o[0] = (x * ax[0] + y * ax[1] + z * ax[2]) * r; o[1] = (x * ay[0] + y * ay[1] + z * ay[2]) * r + EA.land.y; o[2] = (x * az[0] + y * az[1] + z * az[2]) * r; } else { o[0] = x * r; o[1] = y * r; o[2] = z * r; } return o; };
const hill = (m, v) => m / 6371000 * EA[v].R * EA[v].x, rise = (h, v) => (h.m ??= Relief.height(h.la, h.lo)) && hill(h.m, v), spot = (h, v, up = 0) => put3(...dir(h.la, h.lo), EA[v].R + rise(h, v) + up, v, [0, 0, 0]);
function at(p, y, v, o) {
  if (v === 'roots') {                  // threads lean outward going down and wind slowly around the centre, like the strands of a root
    const r = p.rr + clamp((p.b + p.e) / 2 - y, -45, 45) * .07 * Math.min(1, p.depth < 0 ? 0 : p.depth / 3), a = p.ra + (Y1 - y) * .0032;
    o[0] = Math.cos(a) * r; o[1] = hy(y); o[2] = Math.sin(a) * r; }
  else if (v === 'loom') { o[0] = (p.lx - lay.n / 2) * Math.max(.7, Math.min(1.6, 400 / lay.n)); o[1] = hy(y); o[2] = 0; }
  else {
    const s = p.stays; if (!s.length) { return put3(0, 0, 0, 1, v, o); }
    let i = 0; while (i < s.length && s[i].y <= y) i++;
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i)], t = b.y > a.y ? ss(clamp((y - a.y) / (b.y - a.y), 0, 1)) : 0;
    {                                   // up means away from the middle of the Earth
      const A = dir(a.h.la, a.h.lo), B = t ? dir(b.h.la, b.h.lo) : A, e = EA[v], r = e.R + (y - floor) * e.k + rise(a.h, v) * (1 - t) + (t ? rise(b.h, v) * t : 0); let [x, q, z] = great(A, B, t); const h = Math.hypot(x, z) || 1e-6;
      const ex = z / h, ez = -x / h, k = e.s, ux = -q * x / h, uz = -q * z / h, uy = h;   // east and north on the ground, to set neighbours apart
      x += (ex * p.ox - ux * p.oz) * k; q -= uy * p.oz * k; z += (ez * p.ox - uz * p.oz) * k; return put3(x, q, z, r / Math.hypot(x, q, z), v, o); }
  }
  return o;
}
function great(A, B, t) { const c = clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1), w = Math.acos(c); if (w < 1e-4) return A; if (w > 3.12) { const m = [A[2] || .1, .3, -A[0] || .1], n = Math.hypot(...m), M = m.map(x => x / n); return t < .5 ? great(A, M, t * 2) : great(M, B, t * 2 - 1); } const s = Math.sin(w), a = Math.sin((1 - t) * w) / s, b = Math.sin(t * w) / s; return [A[0] * a + B[0] * b, A[1] * a + B[1] * b, A[2] * a + B[2] * b]; }
const placed = p => p.stays.length > 0, onMap = v => v === 'land' || v === 'globe'; let floor = 0;
/* a point between two threads; on the globe it follows the curve of the Earth */
function mix(a, b, t, v, o, lift = 0) { if (!onMap(v)) { for (let j = 0; j < 3; j++) o[j] = a[j] + (b[j] - a[j]) * t; o[1] += Math.sin(t * Math.PI) * lift; return o; }
  const c = EA[v].y, A = [a[0], a[1] - c, a[2]], B = [b[0], b[1] - c, b[2]], ra = Math.hypot(...A), rb = Math.hypot(...B), w = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), r = ra + (rb - ra) * t + (Math.min(lift, w * .1) + w * (v === 'globe' ? .09 : .03)) * Math.sin(t * Math.PI), g = great(A.map(x => x / ra), B.map(x => x / rb), t); o[0] = g[0] * r; o[1] = g[1] * r + c; o[2] = g[2] * r; return o; }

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
  return new THREE.ShaderMaterial({uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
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
function drop(o) { if (o) { scene.remove(o); o.traverse(x => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.uniforms?.map?.value.dispose(); x.material?.dispose(); }); } }

/* a small light at every birth whose year is in the file */
function lights(P) {
  const g = new THREE.BufferGeometry(), n = P.length, A = new Float32Array(n * 3), B = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n * 4).fill(1), y = new Float32Array(n);
  P.forEach((p, i) => { c.set(COL[p.branch], i * 3); y[i] = p.b; });
  for (const [k, a, z] of [['aA', A, 3], ['aB', B, 3], ['aCol', c, 3], ['aS', s, 4], ['aY', y, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, z)); g.setAttribute('position', g.attributes.aA);
  const m = material(); m.vertexShader = `attribute vec3 aA,aB,aCol;attribute vec4 aS;attribute float aY;uniform float uM,uS,uDpr,uPx,uYear,uFar,uDim,uThin,uMove,uSoft;varying vec3 vC;varying float vA;
void main(){vec4 c=projectionMatrix*viewMatrix*vec4(mix(aA,aB,uM),1.);gl_Position=c;float st=mix(aS.x,aS.y,uS);gl_PointSize=clamp(5.2*uThin*uPx/max(c.w,.1),6.*uDpr,46.*uDpr);vC=aCol;vA=uDim*(st>1.2?1.:uSoft*(1.-.8*uMove)*smoothstep(uFar*.3,uFar*.75,c.w))*min(st,1.)*mix(aS.z,aS.w,uM)*smoothstep(aY-1.,aY+1.5,uYear)*mix(1.,.4,smoothstep(uFar*.9,uFar*2.1,c.w));}`;
  m.fragmentShader = `precision highp float;varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=((1.-smoothstep(.2,.42,r))+.4*pow(max(1.-r,0.),2.))*vA;gl_FragColor=vec4(mix(vC,vec3(1.,.98,.92),.55*(1.-smoothstep(.1,.5,r)))*a,a*.75);}`;
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; scene.add(mesh);
  return {mesh, move(v) { const m = U.uM.value, o = [0, 0, 0]; for (let i = 0; i < A.length; i++) A[i] += (B[i] - A[i]) * m; P.forEach((p, i) => { B.set(at(p, p.b, v, o), i * 3); s[i * 4 + 2] += (s[i * 4 + 3] - s[i * 4 + 2]) * m; s[i * 4 + 3] = !onMap(v) || placed(p) ? 1 : 0; }); for (const k of ['aA', 'aB', 'aS']) g.attributes[k].needsUpdate = true; },
    mark(f) { const m = U.uS.value; P.forEach((p, i) => { s[i * 4] += (s[i * 4 + 1] - s[i * 4]) * m; s[i * 4 + 1] = f({who: [p]}); }); g.attributes.aS.needsUpdate = true; }};
}

function weave() {
  const thin = clamp(Math.sqrt(300 / D.P.length), .5, 1); U.uThin.value = thin; U.uSoft.value = clamp(900 / D.P.length, .06, 1);
  drop(lives?.mesh); drop(links?.mesh); drop(beads?.mesh);
  lives = ribbons(D.P.map(p => ({who: [p], n: D.P.length > 4000 ? 14 : 36, col: p.branch, w: p === me ? 1.5 : 1.05, year: t => p.b + (p.e - p.b) * t,
    solid: t => { const y = p.b + (p.e - p.b) * t; return y >= p.s1 - .5 && y <= p.s2 + .5 ? 1 : .2; },
    pos: (t, v, o) => at(p, p.b + (p.e - p.b) * t, v, o), show: v => !onMap(v) || placed(p)})));
  const L = [], a = [0, 0, 0], b = [0, 0, 0];
  for (const c of D.P) for (const p of c.parents) { const h = clamp(c.b - p.b, 1, 10), y0 = c.b - h;
    L.push({who: [c, p], kin: 1, n: D.P.length > 4000 ? 9 : 28, col: c.branch >= 4 ? p.branch : c.branch, w: .55, year: t => y0 + h * t, solid: () => Object.keys(c.link).some(k => k.split(',').includes(p.id)) ? .26 : .62,
      pos: (t, v, o) => { at(p, y0 + h * t, v, a); at(c, c.b, v, b); const s = ss(t); if (onMap(v)) return mix(a, b, s, v, o); o[0] = a[0] + (b[0] - a[0]) * s; o[1] = a[1]; o[2] = a[2] + (b[2] - a[2]) * s; return o; }, show: v => !onMap(v) || (placed(c) && placed(p))}); }
  const done = new Set(); for (const f of D.F) if (f.sp.length === 2) { const [p, q] = f.sp, k = [p.i, q.i].sort().join(); if (done.has(k)) continue; done.add(k);
    const m = f.events.find(e => e.tag === 'MARR' && e.date) || [...p.events, ...q.events].find(e => e.tag === 'MARR' && e.date), y = m ? m.date.y : f.ch.length ? Math.min(...f.ch.map(c => c.b)) - 1 : Math.max(p.b, q.b) + 24;
    L.push({who: [p, q], n: 14, col: 6, w: .34, year: () => y, solid: () => m ? .6 : .22, pos: (t, v, o) => { at(p, y, v, a); at(q, y, v, b); return mix(a, b, t, v, o, Math.min(4, Math.hypot(a[0] - b[0], a[2] - b[2]) * .12)); }, show: v => !onMap(v) || (placed(p) && placed(q))}); }
  links = ribbons(L); beads = lights(D.P.filter(p => p.birth));
}

/* ---------- map and year guides ---------- */
function setLand() {
  const c = Pl.middle(geo.spots), up = dir(c.la, c.lo), l = c.lo * rad; ax = [Math.cos(l), 0, -Math.sin(l)]; ay = up; const n = [up[1] * ax[2] - up[2] * ax[1], up[2] * ax[0] - up[0] * ax[2], up[0] * ax[1] - up[1] * ax[0]]; az = n.map(x => -x); midLa = c.la; midLo = c.lo;
  // large enough that four people in five stand within the first view
  const km = geo.spots.flatMap(s => Array(s.who.size).fill(F.km(s, c))).sort((a, b) => a - b), R = clamp(6371 * 72 / Math.max(50, km[Math.floor(km.length * .8)] || 100), 150, 7000), E = EA.land; Object.assign(E, {R, y: -R, s: 1 / R, k: hs * clamp(R / 500, .45, 1)});
  let top = 0; for (let i = 0; i < 400; i++) { const d = Math.sqrt(i / 400) * 130 / R / rad, a = i * 2.39996; top = Math.max(top, Relief.height(clamp(c.la + Math.cos(a) * d, -89, 89), c.lo + Math.sin(a) * d / Math.max(.2, Math.cos(c.la * rad)))); }
  E.x = Math.round(clamp(13 / (Math.max(top, 100) / 6371000 * R), 5, 25));
  const cnt = new Map(); for (const p of D.P.slice().sort((a, b) => a.b - b.b)) { const h = p.stays[0]?.h; if (!h) { p.ox = p.oz = 0; continue; } const k = h.la + ',' + h.lo, i = cnt.get(k) || 0; cnt.set(k, i + 1); const R = Math.sqrt(i) * .95, a = i * 2.39996; p.ox = Math.cos(a) * R; p.oz = Math.sin(a) * R; }
  floor = Math.floor((D.P.filter(placed).reduce((m, p) => Math.min(m, p.b), Y1) - 5) / 10) * 10;
}
function lineSet(pts, color, op) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color, transparent: true, opacity: 0, depthWrite: false, depthTest: false})); m.userData.op = op; m.renderOrder = -1; m.frustumCulled = false; return m; }
const lineOf = (() => { let L = null; return () => { if (L) return L; const use = new Uint8Array(WORLD.a.length), walk = a => { for (const x of a) Array.isArray(x) ? walk(x) : use[x < 0 ? ~x : x]++; }; for (const [, r] of WORLD.c) walk(r);
  return L = WORLD.a.map((a, i) => { const p = []; let x = 0, y = 0; for (let k = 0; k < a.length; k += 2) { x += a[k]; y += a[k + 1]; p.push([x / 100, y / 100]); } return {p, border: use[i] > 1}; }); }; })();
const ringOf = r => { const L = lineOf(), o = []; for (const i of r) { const p = i < 0 ? L[~i].p.slice().reverse() : L[i].p; for (let k = o.length ? 1 : 0; k < p.length; k++) o.push(p[k]); } return o; };
/* land drawn on a canvas; countries of this family a little lighter */
const inside = (r, la, lo) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > la !== r[j][1] > la && lo < (r[j][0] - r[i][0]) * (la - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
function paint(w, h, at2, round, lines) { const anti = [-midLa, midLo > 0 ? midLo - 180 : midLo + 180]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (const [cc, rings] of WORLD.c) { g.beginPath(); for (const r of rings) { const pts = ringOf(r).map(p => at2(p[1], p[0])); if (round) { for (let i = 1; i < pts.length; i++) pts[i][0] -= Math.round((pts[i][0] - pts[i - 1][0]) / w) * w; const e = pts[pts.length - 1], s0 = pts[0]; if (Math.abs(e[0] - s0[0]) > w / 2) pts.push([e[0], h], [s0[0], h]); for (const o of [-w, 0, w]) { pts.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1]) : g.moveTo(p[0] + o, p[1])); g.closePath(); } continue; } if (!round && inside(ringOf(r), ...anti)) g.rect(0, 0, w, h);   // this land holds the far end of the Earth, so its outline is inside out
    pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } g.fillStyle = geo.people[cc] ? '#3f5681' : '#26344f'; g.fill('evenodd'); }
  g.lineWidth = lines; g.strokeStyle = 'rgba(157,180,216,.42)'; g.beginPath(); for (const {p, border} of lineOf()) if (border) { let q = null; for (const [lo, la] of p) { const n = at2(la, lo); q && Math.hypot(n[0] - q[0], n[1] - q[1]) < w / 4 ? g.lineTo(n[0], n[1]) : g.moveTo(n[0], n[1]); q = n; } } g.stroke();
  const x = new THREE.CanvasTexture(c); x.anisotropy = 16; return x; }
const every = () => { const s = Y1 - Y0; return s > 1600 ? 500 : s > 800 ? 200 : s > 280 ? 100 : s > 130 ? 50 : 25; };
/* ground with real mountains. The close Earth is a net of rings around the family, tight in the middle and wide on the far side */
function earth(v) {
  const e = EA[v], near = v === 'land', M = near ? 300 : 260, N = near ? 420 : 520, W = N + 1, pos = new Float32Array((M + 1) * W * 3), uv = new Float32Array((M + 1) * W * 2), sh = new Float32Array((M + 1) * W), hi = new Float32Array((M + 1) * W), nor = new Float32Array((M + 1) * W * 3), idx = [], o = [0, 0, 0];
  let k = 1e-3; if (near) while (k < 12 && Math.PI * k / Math.sinh(k) / M * e.R > 1.1) k += .05; const ang = u => Math.PI * Math.sinh(k * u) / Math.sinh(k), inv = a => Math.asinh(a / Math.PI * Math.sinh(k)) / k;
  for (let i = 0, n = 0; i <= M; i++) for (let j = 0; j <= N; j++, n++) { let x, y, z, la, lo, step;
    if (near) { const u = i / M, a = ang(u), f = j / N * 2 * Math.PI, X = Math.sin(a) * Math.cos(f), Y = Math.cos(a), Z = Math.sin(a) * Math.sin(f); x = X * ax[0] + Y * ay[0] + Z * az[0]; y = X * ax[1] + Y * ay[1] + Z * az[1]; z = X * ax[2] + Y * ay[2] + Z * az[2]; la = Math.asin(clamp(y, -1, 1)) / rad; lo = Math.atan2(x, z) / rad; uv[n * 2] = .5 + u * .5 * Math.cos(f); uv[n * 2 + 1] = .5 - u * .5 * Math.sin(f); step = clamp((ang(Math.min(1, u + 1 / M)) - a) / rad * .7, .05, 1); }
    else { la = 90 - i / M * 180; lo = j / N * 360 - 180; [x, y, z] = dir(la, lo); uv[n * 2] = j / N; uv[n * 2 + 1] = 1 - i / M; step = .4; }
    const m = Relief.height(la, lo, !near), c = Math.max(.15, Math.cos(la * rad)), q = step / c, slope = (Relief.height(la - step, lo + q, !near) - Relief.height(la + step, lo - q, !near)) / (step * 2.83 * 111000) * e.x;   // lit from the north-west, as on paper maps
    put3(x, y, z, e.R + hill(m, v), v, o); pos.set(o, n * 3); put3(x, y, z, 1, v, o); nor[n * 3] = o[0]; nor[n * 3 + 1] = o[1] - (near ? e.y : 0); nor[n * 3 + 2] = o[2]; sh[n] = clamp(1 + slope * 1.5, .5, 1.75); hi[n] = m;
    if (i < M && j < N) { const a = n, b = n + 1, c2 = n + W, d = c2 + 1; idx.push(a, c2, b, b, c2, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aSh', new THREE.BufferAttribute(sh, 1)); g.setAttribute('aHi', new THREE.BufferAttribute(hi, 1)); g.setIndex(idx);
  const polar = (la, lo) => { const d = dir(la, lo), X = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2], Y = d[0] * ay[0] + d[1] * ay[1] + d[2] * ay[2], Z = d[0] * az[0] + d[1] * az[1] + d[2] * az[2], h = Math.hypot(X, Z) || 1e-9, u = inv(Math.acos(clamp(Y, -1, 1))); return [2048 + X / h * u * 2048, 2048 + Z / h * u * 2048]; };
  const map = near ? paint(4096, 4096, polar, false, 2.2) : paint(4096, 2048, (la, lo) => [(lo + 180) / 360 * 4096, (90 - la) / 180 * 2048], true, 1.3);
  const mat = new THREE.ShaderMaterial({uniforms: {map: {value: map}, opacity: {value: 0}, rim: {value: near ? .5 : 1}}, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
    vertexShader: 'attribute float aSh,aHi;varying float vS,vH;varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vS=aSh;vH=aHi;vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform sampler2D map;uniform float opacity,rim;varying float vS,vH;varying vec2 vU;varying vec3 vN,vP;void main(){vec4 t=texture2D(map,vU);vec3 l=t.rgb/max(t.a,.01);l=mix(l,vec3(.50,.55,.66),.8*smoothstep(150.,5200.,vH))*vS;vec3 c=mix(vec3(.040,.060,.105),l,t.a);float f=abs(dot(normalize(vN),normalize(-vP)));c=c*(.6+.45*f)+rim*vec3(.16,.24,.42)*pow(1.-f,3.);gl_FragColor=vec4(c,opacity);}'});
  Object.defineProperty(mat, 'opacity', {get() { return this.uniforms.opacity.value; }, set(x) { if (this.uniforms?.opacity) { this.uniforms.opacity.value = x; this.depthWrite = x > .5; } }});
  const mesh = new THREE.Mesh(g, mat), L = []; mesh.userData.op = 1; mesh.renderOrder = -3; mesh.frustumCulled = false;
  for (const {p, border} of lineOf()) if (!border) { let q = null; for (const [lo, la] of p) { const d = spot({la, lo, m: Relief.height(la, lo, !near)}, v, near ? .12 : .1); if (q) L.push(...q, ...d); q = d; } }
  const coast = lineSet(L, 0x9db4d8, .5); coast.material.depthTest = true; coast.material.fog = near; coast.frustumCulled = false; const G = new THREE.Group(); G.add(mesh, coast); return G;
}
function buildGuides() {
  for (const k in guides) if (!ground || !onMap(k)) drop(guides[k]); guides = {};
  ground ||= {land: earth('land'), globe: earth('globe')}; Object.assign(guides, ground);   // the Earth is made once for each file
  const ring = [], loom = [], W = lay.n / 2 * Math.max(.7, Math.min(1.6, 400 / lay.n)) + 8, st = every();
  for (let y = Math.ceil(Y0 / st) * st; y <= Y1; y += st) { const R = lay.maxR + 8; for (let i = 0; i < 128; i++) for (const j of [i, i + 1]) ring.push(Math.cos(j / 64 * Math.PI) * R, hy(y), Math.sin(j / 64 * Math.PI) * R); loom.push(-W, hy(y), 0, W, hy(y), 0); }
  guides.roots = lineSet(ring, 0x9db4d8, .17); guides.loom = lineSet(loom, 0x9db4d8, .2); guides.roots.userData.R = lay.maxR + 8; guides.loom.userData.R = W;
  for (const k in guides) scene.add(guides[k]);
}
function fadeGuides(dt) {
  let mv = false;
  for (const k in guides) { const on = k === view; let any = 0;
    guides[k].traverse(o => { if (!o.material) return; const g = o.userData.op * (on ? 1 : 0), d = g - o.material.opacity; o.material.opacity += Math.abs(d) < .002 ? d : d * (1 - Math.exp(-dt * 2.5)); if (Math.abs(d) > .002) mv = true; any = Math.max(any, o.material.opacity); }); guides[k].visible = any > .003; }
  return mv;
}

/* ---------- views ---------- */
function home(v = view) {
  const mid = hy((Y0 + Y1) / 2), asp = Math.min(1.7, innerWidth / innerHeight);
  if (v === 'roots') Object.assign(T, {x: 0, y: mid * .86, z: 0, d: Math.max(lay.maxR * 2.9, (Y1 - Y0) * hs * 1.95) * (1.6 / Math.max(asp, .7)), e: .3});
  if (v === 'loom') { Object.assign(T, {x: 0, y: mid * .9, z: 0, d: Math.max(guides.loom.userData.R * 2.45 * 1.6 / asp, (Y1 - Y0) * hs * 1.7), e: .04}); turnTo(0); }
  if (v === 'globe') { const m = geo.spots.slice(0, 60), d = [0, 0, 0]; for (const s of m) { const q = dir(s.la, s.lo); for (let j = 0; j < 3; j++) d[j] += q[j] * Math.sqrt(s.who.size); } const n = Math.hypot(...d); const tight = clamp((n / (m.reduce((a, s) => a + Math.sqrt(s.who.size), 0) || 1) - .9) * 10, 0, 1); Object.assign(T, {x: 0, y: 0, z: 0, d: (455 - 95 * tight) * (1.6 / Math.max(asp, .7)), e: n ? clamp(Math.asin(d[1] / n) * .7, -1, 1) : .4}); turnTo(n ? Math.atan2(d[0], d[2]) : 0); }
  if (v === 'land') { Object.assign(T, {x: 0, y: (Y1 - floor) * EA.land.k * .36 - clamp(500 - EA.land.R, 0, 350) * .6, z: 0, d: (365 + 40000 / EA.land.R) * (1.6 / Math.max(asp, .7)), e: .42}); turnTo(0); }
}
function hint() {
  let s = t('h_' + (onMap(view) ? 'land' : view)); if (onMap(view)) { const off = D.P.filter(p => !placed(p)).length, wide = D.P.filter(p => placed(p) && p.stays.every(x => x.h.how === 'region' || x.h.how === 'country')).length; if (off) s += ' ' + t('h_none', {n: nf(off)}); if (wide) s += ' ' + t('h_wide', {n: nf(wide)}); s += ' ' + t('h_tall', {n: EA[view].x}); }
  if (view === 'land') s += ' ' + t('h_drag'); $('#hint').textContent = s; }
function setView(v) {
  view = v; for (const b of $('#views').children) b.setAttribute('aria-pressed', b.dataset.v === v);
  lives.move(v); links.move(v); beads.move(v); U.uM.value = calm ? 1 : 0; morph = U.uM.value; if (calm) U.uDim.value = 1;
  hint();   sel ? focus(sel) : home(v); dirty = true;
}
let morph = 1, mark = 1;
function focus(p) { const o = at(p, (p.b + p.e) / 2, view, [0, 0, 0]); if (onMap(view) && !placed(p)) return home();
  if (view === 'globe') { const n = Math.hypot(...o), la = Math.asin(o[1] / n) / rad; Object.assign(T, {x: o[0], y: o[1], z: o[2], d: 75, e: clamp((la - 42) * rad, -1.35, 1.35)}); turnTo(Math.atan2(o[0], o[2])); dirty = true; return; }
  Object.assign(T, {x: o[0], y: o[1], z: o[2], d: view === 'loom' ? 95 : 105, e: view === 'loom' ? .06 : .24}); if (view === 'roots' && p.depth > 0) turnTo(Math.atan2(o[0], o[2])); if (view === 'loom' || view === 'land') turnTo(0); dirty = true; }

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
const masked = p => hideLiving && p.living, nm = p => masked(p) ? t('living') : p.name === 'Name not in the file' ? t('noname') : p.name, rel_ = p => Wd.kin(p.kin), dt = d => F.dateText(d, Wd.dates(), Wd.lang), yr = y => y < 0 ? -y + ' BC' : y;
const span = p => masked(p) ? '' : !p.birth && !p.death && p.adult ? t('active', {a: `${p.adult}–${p.adultTo}`}) : (p.birth ? (p.birth.exact ? '' : '~') + yr(p.birth.y) : '?') + '–' + (p.death ? (p.death.exact ? '' : '~') + yr(p.death.y) : p.living ? '' : '?');
const who = (p, x = '') => `<button class="p" data-p="${p.i}">${esc(nm(p))} <small>${span(p)}</small>${x}</button>`;
function card(html) {
  const c = $('#card'); if (html) { c.innerHTML = `<button class="x" aria-label="${t('close')}">×</button>` + html; c.hidden = false; c.scrollTop = 0; return; }
  if (!sel) { panel = null; c.hidden = true; return; } const p = sel; panel = null; let h = `<h2>${esc(nm(p))}</h2><p class="rel">${esc(rel_(p))}</p>`;
  if (tour) h += `<p class="unk">${t('stepno', {i: tour.i, n: tour.line.length - 1})}</p>`;
  if (masked(p)) h += `<p>${t('l_hidden')}</p>`;
  else { const row = (a, b, u) => h += `<dt>${esc(a)}</dt><dd${u ? ' class="unk"' : ''}>${esc(b)}</dd>`, evs = [...p.events, ...p.fams.flatMap(f => f.events)].map((e, i) => ({...e, i})).sort((a, b) => (a.date?.y ?? (a.tag === 'BIRT' ? -9999 : 9999)) - (b.date?.y ?? (b.tag === 'BIRT' ? -9999 : 9999)) || a.i - b.i), seen = new Set(); h += '<dl>';
    if (!p.birth) row(t('BIRT'), t('notin'), 1);
    for (const e of evs) { if (!e.date && !e.place && !e.text) continue; const x = [e.date && dt(e.date), e.place, e.text].filter(Boolean).join(', '), l = e.tag === 'EVEN' && e.label !== 'Event' ? e.label : t(e.tag), k = l + x; if (seen.has(k)) continue; seen.add(k); row(l, x); }
    if (!p.death && !p.living) row(t('DEAT'), t('notin'), 1); if (p.married) row(t('married'), p.married); if (p.alias.length) row(t('also'), p.alias.slice(0, 6).join('; ')); if (p.from) row(t('source'), p.from); h += '</dl>';
    for (const d of p.diff) h += `<p class="unk">${t('differ')}: ${esc(d)}</p>`;
    const lived = hist.events.filter(e => e.who.includes(p)).sort((a, b) => a.a - b.a); if (lived.length) h += `<p class="unk">${t('hist')}: ${lived.map(e => esc(evName(e)) + ' ' + evYears(e)).join(', ')}</p>`;
    const at_ = [...new Map(p.stays.filter(s => sure(s.h)).map(s => [s.h.name, s.h])).values()]; if (at_.length) h += `<h3>${t('today')}</h3>` + at_.slice(0, 6).map(x => see(x, true)).join('');
    for (const n of p.notes) h += n.length > 260 ? `<details><summary>${esc(n.slice(0, 120))}…</summary><p class="note">${esc(n)}</p></details>` : `<p class="note">${esc(n)}</p>`; }
  const how = (a, b) => { const k = Object.keys(a.link).find(k => k.split(',').includes(b.id)); return k ? ` <small>(${t(a.link[k])})</small>` : ''; };
  for (const [k, a] of [['parents', p.parents], ['partners', p.spouses], ['children', p.children]]) if (a.length) h += `<h3>${t(k)}</h3>` + a.map(x => who(x, k === 'parents' ? how(p, x) : k === 'children' ? how(x, p) : '')).join('');
  h += '<div class="row">'; if (tour) h += `<button data-a="prev">${t('back')}</button><button data-a="next">${t('further')}</button><button data-a="stop">${t('endwalk')}</button>`; else if (p !== me) h += `<button data-a="line">${t('walkto')}</button><button data-a="center">${t('centre')}</button>`; card(h + '</div>');
}
function walk(line, i = 0) { tour = {line, i}; setYear(Y1); select(line[i]); }
/* plain links: nothing is fetched or sent until one is clicked, and then only the point on the map */
const see = (h, name) => { const a = (h.la).toFixed(2), o = (h.lo).toFixed(2), l = (u, k) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t(k)}</a>`; return `<p class="see">${name ? esc(h.name) + ': ' : ''}${l(`https://www.mapillary.com/app/?lat=${a}&lng=${o}&z=13`, 'photos')} · ${l(`https://www.google.com/maps/@?api=1&map_action=map&center=${a}%2C${o}&zoom=13&basemap=satellite`, 'sat')}</p>`; };
const plist = a => '<ul>' + a.join('') + '</ul>', openPanel = (f, ...a) => { sel = null; tour = null; highlight(); f(...a); panel = () => f(...a); };
const evName = e => { const own = {fi: 'FI', sv: 'SE', es: 'ES MX GT SV HN NI CR PA CU DO PR CO VE EC PE BO CL AR UY PY', pt: 'PT BR', de: 'DE AT CH', fr: 'FR HT BE LU CA DZ MA'}[Wd.lang]; return own?.split(' ').includes(e.cc) && e.own && !(e.cc === 'BE') ? e.own : e.en; };
const evYears = e => e.a === e.b ? `${e.a}` : `${e.a}–${e.b}`, land = cc => Pl.countryName(cc, Wd.lang), several = () => new Set(hist.events.map(e => e.cc)).size > 1;
function showFacts() { const c = Object.entries(geo.people).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${land(k)} (${nf(n)})`).join(', ');
  card(`<h2>${t('facts')}</h2>` + plist(F.facts(D.P, me).filter(f => !f[2] || !masked(f[2])).map(([k, v, p]) => `<li><h3>${t(k, {y: v.y, z: v.y + 99})}</h3>${esc(k === 'f_first' ? dt(v.d) : k === 'f_names' ? v.t : t('v_' + k.slice(2), {...v, n: nf(v.n)}))}${p ? who(p) : ''}</li>`).concat(c ? `<li><h3>${t('f_land')}</h3>${esc(c)}</li>` : []))); }
function showChecks() { const c = F.checks(D.P).filter(x => !masked(x[2]) && !(x[1].q && masked(x[1].q)));
  card(`<h2>${t('check')}</h2><p class="unk">${t('ck_t')}</p>` + (c.length ? plist(c.map(([k, v, p]) => `<li>${who(p)}${esc(t(k, {...v, q: v.q?.name}))}</li>`)) : `<p>${t('ck_0')}</p>`) + (D.apart.length ? `<h3>${t('differ')}</h3>` + plist(D.apart.map(x => `<li>${esc(x)}</li>`)) : '')
    + (geo.odd.length ? `<h3>${t('places')}</h3><details><summary>${t('p_n', {n: geo.odd.length})}</summary>` + plist(geo.odd.slice(0, 400).map(o => `<li>${esc(o.r)}<br><span class="unk">${esc(t('p_' + o.why, {t: o.to}))}</span></li>`)) + '</details>' : '')); }
const noHist = () => hist.none.length ? t('hi_no', {c: hist.none.map(land).join(', ')}) : '';
function showHist() { const l = hist.events.slice().sort((a, b) => a.a - b.a); card(`<h2>${t('hist')}</h2><p class="unk">${t('hi_t')} ${esc(noHist())}</p>` + (l.length ? plist(l.map(e => `<li><button class="p" data-e="${hist.events.indexOf(e)}">${esc(evName(e))} <small>${evYears(e)}, ${esc(land(e.cc))}</small></button><span class="unk">${t('hi_n', {n: nf(e.who.length)})}</span></li>`)) : `<p>${t('hi_0')}</p>`)); }
function showEvent(i) { const e = hist.events[i]; setYear(Math.min(e.b, Y1)); const w = e.who.slice().sort((a, b) => a.b - b.b); card(`<h2>${esc(evName(e))}</h2><p class="rel">${evYears(e)}, ${esc(land(e.cc))}</p><p class="unk">${t('hi_n', {n: nf(w.length)})}</p>` + w.slice(0, 250).map(p => who(p)).join('') + (w.length > 250 ? `<p>${t('more', {n: nf(w.length - 250)})}</p>` : '')); }
function showShare() { card(`<h2>${t('share')}</h2><p>${t('share_t')}</p><div class="row"><button data-s="1">${t('share_no')}</button><button data-s="0">${t('share_all')}</button></div><p class="unk">${t('share_note')}</p>`); }
const give = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
const fileName = x => ($('#title').textContent.replace(/[^\p{L}\p{N} ]/gu, '').trim() || 'family') + x;
async function savePage(hide) { const get = async f => { const r = await fetch(f); if (!r.ok) throw Error(f); return r.text(); }; const used = {}; for (const [k, v] of geo.res) used[k] = v; give(new Blob([await Share.page(get, rawText, used, hide, me.id, Wd.lang, Relief.squares(midLa, midLo))], {type: 'text/html'}), fileName('.html')); }
function savePicture() { const g = $('#gl'), c = document.createElement('canvas'); c.width = g.width; c.height = g.height; const x = c.getContext('2d'), k = g.width / innerWidth, b = x.createRadialGradient(c.width / 2, c.height * .2, 0, c.width / 2, c.height * .2, c.width * .8); b.addColorStop(0, '#1c2740'); b.addColorStop(.5, '#111828'); b.addColorStop(1, '#0a0e18'); x.fillStyle = b; x.fillRect(0, 0, c.width, c.height);
  renderer.render(scene, cam); x.drawImage(g, 0, 0); x.drawImage($('#over'), 0, 0); x.fillStyle = '#efe9dc'; x.font = `${34 * k}px Georgia,serif`; x.fillText($('#title').textContent, 26 * k, 50 * k); c.toBlob(b => give(b, fileName('.png'))); }

/* ---------- time ---------- */
let alive = [];
function setYear(y) { year = clamp(y, Y0, Y1); U.uYear.value = year >= Y1 ? 3000 : year; $('#yr').value = Math.round(year); $('#year').textContent = yr(Math.round(year)); if (year >= Y1) playing = false; $('#play').textContent = t(playing ? 'pause' : 'grow'); drawTime(); dirty = true; }
function drawTime() {
  const c = $('#tl'), w = c.clientWidth, h = c.clientHeight, r = Math.min(2, devicePixelRatio); if (!w) return; if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const X = y => (y - Y0) / (Y1 - Y0) * w, B = h - 20, top = Math.max(1, ...alive), H = B - 46; g.font = '11px "Segoe UI",system-ui,sans-serif';
  const area = (to, f) => { g.beginPath(); g.moveTo(0, B); for (let y = Y0; y <= to; y++) g.lineTo(X(y), B - alive[y - Y0] / top * H); g.lineTo(X(to), B); g.fillStyle = f; g.fill(); };
  for (const e of hist.events) if (e.on) { g.fillStyle = 'rgba(240,198,116,.13)'; g.fillRect(X(Math.max(e.a, Y0)), 34, Math.max(2, X(e.b) - X(Math.max(e.a, Y0))), B - 34); }
  area(Y1, 'rgba(160,178,210,.22)'); area(Math.floor(year), 'rgba(215,222,236,.55)');
  let st = 10; for (const s of [10, 25, 50, 100, 200, 500, 1000]) { st = s; if (X(Y0 + s) > 46) break; } g.fillStyle = '#8b93a3'; for (let y = Math.ceil(Y0 / st) * st; y <= Y1; y += st) g.fillText(yr(y), clamp(X(y) - 12, 0, w - 26), h - 5);
  g.fillStyle = '#f0c674'; g.fillRect(clamp(X(year) - 1, 0, w - 2), 34, 2, B - 34); const s = t('alive', {n: nf(alive[Math.floor(year) - Y0])}), tw = g.measureText(s).width; g.fillStyle = '#efe9dc'; g.fillText(s, X(year) + tw + 12 > w ? X(year) - tw - 8 : X(year) + 8, 46);
}
/* names of events above the timeline: the ones most of the family lived through get their place first */
function drawEvents() {
  const box = $('#evs'), w = box.clientWidth; if (!w) return; box.innerHTML = ''; const rows = [[], []], g = $('#tl').getContext('2d'), many = several(); g.font = '11px "Segoe UI",system-ui,sans-serif';
  hist.events.forEach((e, i) => { e.on = false; if (e.b < Y0 || e.a > Y1) return; const s = evName(e) + (many ? ` · ${e.cc}` : ''), m = g.measureText(s).width + 10, x = clamp(((e.a + e.b) / 2 - Y0) / (Y1 - Y0) * w - m / 2, 0, Math.max(0, w - m)); const k = rows.findIndex(r => !r.some(q => q[0] < x + m && q[1] > x)); if (k < 0) return; rows[k].push([x, x + m]); e.on = true;
    const b = document.createElement('button'); b.textContent = s; b.dataset.e = i; b.title = `${evYears(e)}, ${land(e.cc)}. ${t('hi_n', {n: e.who.length})}`; b.style.cssText = `left:${x}px;top:${k ? 0 : 16}px`; box.append(b); });
}

/* ---------- labels ---------- */
const ov = $('#over').getContext('2d'), v3 = new THREE.Vector3(), lab = new Map();
const scr = (x, y, z) => { v3.set(x, y, z).project(cam); return v3.z > 1 ? null : [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z]; };
/* is a point hidden by the Earth? */
const behind = o => { const e = EA[view], c = cam.position, cy = c.y - e.y, dx = o[0] - c.x, dy = o[1] - c.y, dz = o[2] - c.z, A = dx * dx + dy * dy + dz * dz, b = (c.x * dx + cy * dy + c.z * dz) / A, q = (c.x * c.x + cy * cy + c.z * c.z - (e.R * .996) ** 2) / A, s = b * b - q; return s > 0 && -b - Math.sqrt(s) > 0 && -b - Math.sqrt(s) < .998; };
const sure = h => h && h.how !== 'region' && h.how !== 'country';
function labels(dt) {
  const boxes = [], want = []; let mv = false; const o = [0, 0, 0]; ov.clearRect(0, 0, innerWidth, innerHeight); ov.lineJoin = 'round'; ov.strokeStyle = 'rgba(12,17,28,.9)'; ov.lineWidth = 3.5;
  const hits = b => boxes.some(a => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  for (const s of ['header', '#tools', '#card', '#time', '#legend']) { const r = $(s).getBoundingClientRect(); if (r.width) boxes.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); }
  const put = (k, t, x, y, font, col, pr) => want.push({k, t, x, y, font, col, pr});
  if (morph >= 1) {
    if (view === 'roots') { const R = guides.roots.userData.R; const st = every(); for (let y = Math.ceil(Y0 / st) * st; y <= Y1; y += st) { const a = C.a - 1.45, q = scr(Math.sin(a) * R, hy(y), Math.cos(a) * R); if (q) put('y' + y, '' + yr(y), q[0], q[1], '15px Georgia,serif', '#aab8d2', 2); } }
    if (view === 'loom') { const st = every(); for (let y = Math.ceil(Y0 / st) * st; y <= Y1; y += st) { const q = scr(-guides.loom.userData.R, hy(y), 0); if (q) put('y' + y, '' + yr(y), Math.max(34, q[0] - 24), q[1], '15px Georgia,serif', '#aab8d2', 2); } }
    if (view === 'land') { for (const s of geo.spots) { const p = spot(s, 'land'); if (behind(p)) continue; const q = scr(...p); if (q) put('s' + s.name + s.la, s.name, q[0], q[1] + 16 + Math.min(14, Math.sqrt(s.who.size) * 1.5), '15px Georgia,serif', '#c3d2ee', 3 + s.who.size / 100); } }
    if (view === 'globe') for (const s of geo.spots.slice(0, 400)) { const d = spot(s, 'globe'); if (behind(d)) continue; const q = scr(...d); if (q) put('s' + s.name + s.la, s.name, q[0], q[1] + 14, '14px Georgia,serif', '#c3d2ee', 3 + s.who.size / 100); }
    for (const p of D.P) { const main = p === (tour ? tour.line[tour.i] : sel), h = hot.has(p); if (hot.size && !h) continue; if (onMap(view) && !placed(p)) continue; if (p.b > year) continue;
      const y = main && year >= Y1 ? (p.b + p.e) / 2 : Math.min(p.e, year); at(p, y, view, o); const d = Math.hypot(o[0] - cam.position.x, o[1] - cam.position.y, o[2] - cam.position.z); if (onMap(view) && behind(o)) continue; const kin = p.depth >= 0 && p.depth <= 4 && rel.anc.has(p); if (!h && p !== hover && p !== me && (!kin || view === 'globe') && d > (view === 'globe' ? 110 : 190)) continue; const q = scr(...o); if (!q) continue;
      put(p.i, nm(p) + (h || d < 120 ? '  ' + span(p) : ''), q[0], q[1] - 9, (main ? '600 16px' : h || p === me ? '14px' : '12.5px') + ' "Segoe UI",system-ui,sans-serif', main ? '#fff6dd' : css(p.branch), main ? 99 : p === me ? 50 : h ? 40 : kin && d > 190 && view !== 'globe' ? 2 - p.depth / 10 : 1 - d / 1000); }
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
  for (const p of D.P) { if (p.b > year || (onMap(view) && !placed(p)) ) continue; let a = null; const N = onMap(view) ? 10 : view === 'roots' ? 5 : 1, e = Math.min(p.e, year);
    for (let i = 0; i <= N; i++) { at(p, p.b + (e - p.b) * i / N, view, o); const b = onMap(view) && behind(o) ? null : scr(...o); if (a && b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + dx * t - mx, a[1] + dy * t - my) + (hot.size && !hot.has(p) ? 4 : 0) + b[2] * 2 - 2; if (d < bd) { bd = d; best = p; } } a = b; } }
  return best; }
gl.addEventListener('pointerdown', e => { if (!D) return; gl.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = {x: e.clientX, y: e.clientY, m: 0, pan: e.button === 2 || e.shiftKey, turn: e.button === 2 || e.ctrlKey}; gl.classList.add('drag'); });
gl.addEventListener('pointermove', e => { if (!D) return;
  if (drag && pts.has(e.pointerId)) { const q = pts.get(e.pointerId), dx = e.clientX - q[0], dy = e.clientY - q[1];
    if (pts.size === 2) { const o = [...pts].find(x => x[0] !== e.pointerId)[1]; T.d = clamp(T.d * Math.hypot(q[0] - o[0], q[1] - o[1]) / Math.max(20, Math.hypot(e.clientX - o[0], e.clientY - o[1])), view === 'globe' && !sel ? 108 : 12, 1800); if (view === 'land') { T.e = clamp(T.e + dy * .003, .03, 1.5); shift(dx / 2, 0, true); } else shift(dx / 2, dy / 2); }
    else if (view === 'land' && !drag.turn) shift(dx, dy, !drag.pan); else if ((drag.pan && view !== 'land') || view === 'loom') shift(dx, dy); else { T.a -= dx * .0045 * (view === 'globe' && !sel ? clamp((C.d - 99) / 300, .015, 1) : 1); T.e = clamp(T.e + dy * .004 * (view === 'globe' && !sel ? clamp((C.d - 99) / 300, .015, 1) : 1), view === 'globe' ? -1.5 : view === 'land' ? .03 : -.5, 1.5); }
    pts.set(e.pointerId, [e.clientX, e.clientY]); drag.m += Math.abs(dx) + Math.abs(dy); dirty = true; $('#tip').style.display = 'none'; return; }
  const p = pick(e.clientX, e.clientY), tip = $('#tip'); if (p !== hover) { hover = p; dirty = true; gl.classList.toggle('on', !!p); if (p) tip.innerHTML = `${esc(nm(p))}<small>${span(p)}</small><small>${esc(rel_(p))}</small>`; tip.style.display = p ? 'block' : 'none'; }
  if (p) { tip.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = Math.min(innerHeight - 80, e.clientY + 14) + 'px'; } });
function shift(dx, dy, map) {   // map: along the ground, like any map
  const k = C.d * 2 * Math.tan(cam.fov * Math.PI / 360) / innerHeight; const flat = map || view === 'land' && C.e > .5; if (map) dy /= Math.max(.35, Math.sin(C.e)); const w = new THREE.Vector3(-Math.cos(C.a) * dx * k, flat ? 0 : dy * k, Math.sin(C.a) * dx * k); if (flat) { w.x -= Math.sin(C.a) * dy * k; w.z -= Math.cos(C.a) * dy * k; } w.applyQuaternion(turn);
  const y0 = view === 'land' ? EA.land.y : 0, r0 = Math.hypot(T.x, T.y - y0, T.z); T.x += w.x; T.y += w.y; T.z += w.z; if (view === 'land') { const q = (flat ? r0 : r0 + dy * k) / Math.hypot(T.x, T.y - y0, T.z); T.x *= q; T.z *= q; T.y = (T.y - y0) * q + y0; } }
const up = e => { if (drag && drag.m < 6 && e.type === 'pointerup' && pts.size === 1) { const p = pick(e.clientX, e.clientY); if (p) select(p); else if (sel || tour) { tour = null; select(null); } } pts.delete(e.pointerId); if (!pts.size) { drag = null; gl.classList.remove('drag'); } };
gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up); gl.addEventListener('contextmenu', e => e.preventDefault());
gl.addEventListener('pointerleave', () => { hover = null; $('#tip').style.display = 'none'; });
gl.addEventListener('wheel', e => { e.preventDefault(); if (D) { T.d = clamp(T.d * Math.exp(clamp(e.deltaY, -120, 120) * .0011), view === 'globe' && !sel ? 108 : 12, 1800); dirty = true; } }, {passive: false});

$('#card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('x')) { tour = null; select(null); } else if (b.dataset.p) select(D.P[+b.dataset.p]); else if (b.dataset.e) openPanel(showEvent, +b.dataset.e); else if (b.dataset.s) savePage(b.dataset.s === '1').catch(e => card(`<p>${esc(e.message)}</p>`));
  else ({prev: () => tour.i > 0 && select(tour.line[tour.i - 1]), next: () => tour.i < tour.line.length - 1 && select(tour.line[tour.i + 1]), stop: () => { tour = null; select(sel, false); }, line: () => walk(F.pathBetween(sel).reverse(), 0), center: () => center(sel)})[b.dataset.a]?.(); });
$('#views').addEventListener('click', e => e.target.dataset.v && e.target.dataset.v !== view && setView(e.target.dataset.v));
$('#b-north').onclick = () => { turnTo(0); dirty = true; }; $('#b-above').onclick = above;
$('#b-line').onclick = () => walk(F.deepest(me)); $('#b-facts').onclick = () => openPanel(showFacts); $('#b-check').onclick = () => openPanel(showChecks); $('#b-hist').onclick = () => openPanel(showHist); $('#b-share').onclick = () => openPanel(showShare); $('#b-pic').onclick = savePicture;
$('#evs').onclick = e => e.target.dataset.e && openPanel(showEvent, +e.target.dataset.e);
$('#c-live').onchange = e => { hideLiving = e.target.checked; refresh(); };
/* say everything again: another language, or the living hidden */
function refresh() {
  document.documentElement.lang = Wd.lang; for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); $('#q').placeholder = t('find'); $('#q').setAttribute('aria-label', t('find')); $('#play').textContent = t(playing ? 'pause' : 'grow');
  if (!D) { $('#sub').textContent = t('tag'); return; } titles(); legend(); hint(); drawEvents(); drawTime(); lab.clear(); if (sel) card(); else if (panel) panel(); dirty = true; }
$('#lang').innerHTML = Object.entries(Wd.LANGS).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); $('#lang').onchange = e => { Wd.lang = e.target.value; try { localStorage.lang = Wd.lang; } catch {} refresh(); };
$('#play').onclick = () => { if (!playing && year >= Y1) setYear(Y0); playing = !playing; $('#play').textContent = t(playing ? 'pause' : 'grow'); };
$('#yr').oninput = e => { playing = false; setYear(+e.target.value); };
const search = () => { const q = F.norm($('#q').value).split(/\s+/).filter(Boolean), r = q.length ? D.P.filter(p => { const s = F.norm(`${nm(p)} ${masked(p) ? '' : p.married + ' ' + p.alias.join(' ')} ${span(p)}`); return q.every(w => s.includes(w)); }).slice(0, 14) : []; $('#hits').innerHTML = r.map(p => `<li><button data-p="${p.i}">${esc(nm(p))} ${span(p)}<small>${esc(rel_(p))}</small></button></li>`).join('') || (q.length ? `<li><small>${t('nobody')}</small></li>` : ''); };
$('#q').oninput = search; $('#q').onkeydown = e => { if (e.key === 'Enter') $('#hits button')?.click(); };
$('#hits').onclick = e => { const b = e.target.closest('button'); if (b) { select(D.P[+b.dataset.p]); $('#hits').innerHTML = ''; $('#q').value = ''; } };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !D) return; if (e.key === 'Escape') { tour = null; select(null); home(); } if (tour && e.key === 'ArrowRight') $('[data-a=next]')?.click(); if (tour && e.key === 'ArrowLeft') $('[data-a=prev]')?.click(); });

/* ---------- loading ---------- */
function legend() { $('#legend').innerHTML = rel.legend.map(l => `<div><i style="background:${css(l.c)}"></i>${esc(t('side', {p: nm(l.p)}))}</div>`).join('') + `<div><i style="background:rgba(200,205,215,.25)"></i>${t('unknown')}</div>` + (noHist() ? `<div class="nh">${esc(noHist())}</div>` : ''); }
function center(p) {
  me = p; rel = F.relate(D.P, me); lay = F.layout(D.P, rel.order); sel = null; tour = null; hot = new Set(); lab.clear();
  weave(); buildGuides(); legend(); U.uM.value = 1; for (const r of [lives, links, beads]) { r.move(view); r.move(view); } card(); setView(view); U.uM.value = morph = 1; U.uDim.value = 1; home(); 
  titles();
}
function titles() {
  const s = me.sur || me.given; $('#title').textContent = masked(me) || me.name === 'Living person' ? t('tree') : t('family', {s}); document.title = $('#title').textContent;
  $('#sub').textContent = t('sub', {n: nf(D.P.length), p: nm(me)});
}
let rawText = '';
async function load(text) {
  const d = F.build(text); if (!d.P.length) throw Error(t('s_bad'));
  await Pl.prepare(d.P); const g = Pl.resolve(d.P, window.MY_PLACES), c = Pl.middle(g.spots); await Relief.prepare(c.la, c.lo); D = d; rawText = text; geo = g; ground = null; hist = Pl.history(D.P, geo.people);
  Y0 = Math.floor((D.P.reduce((m, p) => Math.min(m, p.b), 9999) - 5) / 10) * 10; Y1 = NOW; hs = clamp(185 / (Y1 - Y0), .1, .9); alive = Array(Y1 - Y0 + 1).fill(0);
  for (const p of D.P) for (let y = Math.max(Y0, Math.min(p.s1, 9999)); y <= Math.min(Y1, p.s2); y++) alive[y - Y0]++;
  $('#yr').min = Y0; $('#yr').max = Y1; setLand(); EA.globe.k = clamp(75 / (Y1 - floor), .04, .45); for (const e of ['#views', '#tools', '#legend', '#time']) $(e).hidden = false; $('#start').hidden = true; $('#b-share').hidden = !!window.MY_GED || location.protocol === 'file:'; $('#b-open').hidden = !!window.MY_GED;
  center(D.P.find(p => p.id === window.MY_ROOT) || D.P[0]); year = Y1; refresh(); setYear(Y1); Object.assign(C, T); C.d *= 1.25; dirty = true;
}
const tryLoad = async f => { const e = $('#err'); e.textContent = t('s_wait'); try { await new Promise(r => setTimeout(r, 30)); await f(); e.textContent = ''; } catch (x) { console.error(x); e.textContent = x.message; $('#start').hidden = false; } };
const read = async list => { const f = [...list]; if (!f.length) return; const t = await Promise.all(f.map(async x => ({name: x.name, text: F.decode(await x.arrayBuffer())}))); tryLoad(() => load(t.length > 1 ? Merge.merge(t).text : t[0].text)); };
$('#file').onchange = e => { read(e.target.files); e.target.value = ''; }; $('#s-open').onclick = $('#b-open').onclick = () => $('#file').click(); $('#s-sample').onclick = () => tryLoad(async () => { if (!window.SAMPLE_GED) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'data/sample.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); await load(window.SAMPLE_GED); });
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drop'); }); addEventListener('dragleave', () => document.body.classList.remove('drop'));
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drop'); read(e.dataTransfer.files); });

function size() { const r = Math.min(2, devicePixelRatio), w = innerWidth, h = innerHeight; renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, shiftX, shiftY, w, h); U.uRes.value.set(w * r, h * r); U.uDpr.value = r; U.uPx.value = h * r / (2 * Math.tan(cam.fov * Math.PI / 360)); const o = $('#over'); o.width = w * r; o.height = h * r; ov.setTransform(r, 0, 0, r, 0, 0); if (D) { drawEvents(); drawTime(); } dirty = true; }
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
{ let l = null; const q = new URLSearchParams(location.search); try { l = localStorage.lang; } catch {} Wd.lang = Wd.guess([q.get('lang'), l, window.MY_LANG, ...(navigator.languages || [])].filter(Boolean)); $('#lang').value = Wd.lang; refresh();
  if (window.MY_GED) tryLoad(() => load(window.MY_GED)); else if (q.has('sample')) $('#s-sample').click(); }
window.__lt = {setView, select, setYear, walk, showFacts, showChecks, showHist, showEvent, openPanel, center, load, refresh, get hist() { return hist; }, get D() { return D; }, get me() { return me; }, get T() { return T; }, get C() { return C; }, F, pick, get year() { return year; }, get morph() { return morph; }, get sel() { return sel; }, get geo() { return geo; }};
})();
