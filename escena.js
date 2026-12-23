// Escena 3D: mar, barco e islas. Todo se dibuja con código, sin modelos externos.
import * as T from 'three';
const V = window.viaje, lienzo = document.getElementById('mar');
const C = h => new T.Color(h), V3 = (x, y, z) => new T.Vector3(x, y, z);
let R; try { R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); } catch { lienzo.remove(); }
if (R) {
const chico = innerWidth < 860;
let nitidez = Math.min(devicePixelRatio, chico ? 1.5 : 1.75); R.setPixelRatio(nitidez);
const E = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .5, 900);
E.fog = new T.Fog(0xffffff, 90, 330);

// --- Luz y materiales de dibujo animado: tres tonos y contorno de tinta ---
const sol = new T.DirectionalLight(0xffffff, 2.6), amb = new T.HemisphereLight(0xffffff, 0x5588aa, 1.5); E.add(sol, sol.target, amb);
const rampa = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); rampa.minFilter = rampa.magFilter = T.NearestFilter; rampa.needsUpdate = true;
const mem = {}, mat = (h, o = {}) => mem[h + JSON.stringify(o)] ??= new T.MeshToonMaterial({ color: h, gradientMap: rampa, side: T.DoubleSide, ...o });
const tinta = {}, matTinta = g => tinta[g] ??= Object.assign(new T.MeshBasicMaterial({ color: 0x12233f, side: T.BackSide }), { onBeforeCompile(s) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${g.toFixed(3)};`); }, customProgramCacheKey: () => 't' + g });
function contorno(geo) { // normales promediadas por vértice, para que el borde no se abra en las esquinas
  const q = geo.clone(), p = q.attributes.position, n = q.attributes.normal, m = new Map(), k = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) { const v = m.get(k(i)) || V3(0, 0, 0); v.add(V3(n.getX(i), n.getY(i), n.getZ(i))); m.set(k(i), v); }
  m.forEach(v => v.normalize()); for (let i = 0; i < p.count; i++) { const v = m.get(k(i)); n.setXYZ(i, v.x, v.y, v.z); } return q;
}
function M(padre, geo, color, [x = 0, y = 0, z = 0] = [], g = .07, rot) {
  const m = new T.Mesh(geo, typeof color === 'object' ? color : mat(color)); m.position.set(x, y, z); if (rot) m.rotation.set(...rot);
  if (g) { const b = new T.Mesh(contorno(geo), matTinta(g)); b.userData.g = g; m.add(b); } padre.add(m); return m;
}
const caja = (a, b, c) => new T.BoxGeometry(a, b, c), cil = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n), esf = (r, n = 16) => new T.SphereGeometry(r, n, n * .7 | 0), G = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };

// --- Momentos del día, uno por parada ---
const dia = [
  { arr: '#0a5cc4', hor: '#a5e4ff', mar: '#0a58b4', cla: '#1f8fe0', luz: '#fff4dc', i: 2.7, a: 1.6, s: [.5, .75, .5], e: 0 },
  { arr: '#0b74d6', hor: '#c4f2ff', mar: '#0873b8', cla: '#22b3d6', luz: '#ffffff', i: 2.8, a: 1.7, s: [-.4, .85, .5], e: 0 },
  { arr: '#2f7fcf', hor: '#ffe19a', mar: '#0c6aa6', cla: '#3fb0c4', luz: '#ffe2a0', i: 2.8, a: 1.5, s: [.6, .5, .4], e: 0 },
  { arr: '#7a3f8f', hor: '#ff9d57', mar: '#2b4f94', cla: '#e0815f', luz: '#ffb070', i: 2.7, a: 1.3, s: [-.55, .22, -.35], e: .1 },
  { arr: '#0b0f38', hor: '#34479c', mar: '#0f1c5c', cla: '#2b46a0', luz: '#a9bcff', i: 1.7, a: 1.25, s: [.4, .55, .2], e: 1 },
  { arr: '#3d6fc9', hor: '#ffc38a', mar: '#24599f', cla: '#f2a06f', luz: '#ffd3a3', i: 2.7, a: 1.5, s: [-.18, .13, -1], e: .05 },
].map(d => ({ ...d, arr: C(d.arr), hor: C(d.hor), mar: C(d.mar), cla: C(d.cla), luz: C(d.luz), s: V3(...d.s).normalize() }));

// --- Cielo ---
const uC = { arr: { value: C(0) }, hor: { value: C(0) }, luz: { value: C(0) }, s: { value: V3(0, 1, 0) }, e: { value: 0 }, t: { value: 0 } };
const cielo = new T.Mesh(new T.SphereGeometry(700, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uC,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 arr,hor,luz,s;uniform float e,t;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 n=normalize(d);vec3 c=mix(hor,arr,smoothstep(0.,.24,n.y));float k=dot(n,normalize(s));
  c=mix(c,mix(c,luz,.45),smoothstep(.95,.952,k)*.5);c=mix(c,luz*1.05,smoothstep(.9885,.989,k));
  vec3 q=floor(n*95.);vec3 f=fract(n*95.)-.5;float w=step(.988,h(q))*smoothstep(.34,.1,length(f))*e*smoothstep(.03,.2,n.y);
  c+=w*(.6+.4*sin(t*2.+h(q)*300.));gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` })); E.add(cielo);

// --- Mar: la misma ola en el shader y en JS, para que el barco flote de verdad ---
const olas = [[.13, .09, 1.1, .55], [-.07, .16, 1.4, .4], [.24, -.12, 1.9, .18]];
const alto = (x, z, t) => olas.reduce((s, [a, b, w, h]) => s + Math.sin(x * a + z * b + t * w) * h, 0);
const islas = [[-10, -60, 13], [75, -135, 13], [-5, -215, 14], [75, -290, 9]];
const celdas = (() => {
  const n = chico ? 512 : 1024, q = 16, d = new Uint8Array(n * n), P = [], az = k => { const v = Math.sin(k) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < q * q; i++) P.push(.5 + .42 * Math.sin(6.28 * az(i * 12.9 + 4)), .5 + .42 * Math.sin(6.28 * az(i * 78.2 + 9)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * q, v = y / n * q, i = u | 0, j = v | 0; let a = 9, b = 9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = ((j + dy + q) % q * q + (i + dx + q) % q) * 2, ex = i + dx + P[k] - u, ey = j + dy + P[k + 1] - v, e = ex * ex + ey * ey; if (e < a) { b = a; a = e; } else if (e < b) b = e; } d[y * n + x] = Math.min(255, (Math.sqrt(b) - Math.sqrt(a)) * 255); }
  const t = new T.DataTexture(d, n, n, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const uM = { cel: { value: celdas }, ...T.UniformsUtils.clone(T.UniformsLib.fog), mar: { value: C(0) }, cla: { value: C(0) }, hor: uC.hor, luz: uC.luz, s: uC.s, t: uC.t, isl: { value: islas.map(i => V3(...i)) }, bar: { value: new T.Vector4() }, ojo: { value: V3() } };
const mar = new T.Mesh(new T.PlaneGeometry(760, 760, chico ? 130 : 220, chico ? 130 : 220).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: uM,
  vertexShader: `varying vec3 w;uniform float t;void main(){w=(modelMatrix*vec4(position,1.)).xyz;
  w.y=${olas.map(([a, b, k, h]) => `sin(w.x*${a.toFixed(3)}+w.z*${b.toFixed(3)}+t*${k.toFixed(2)})*${h.toFixed(2)}`).join('+')};gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `varying vec3 w;uniform vec3 mar,cla,hor,luz,s,isl[4],ojo;uniform vec4 bar;uniform float t;uniform sampler2D cel;
  void main(){vec2 p=w.xz;float D=length(ojo-w);float cerca=1.-smoothstep(35.,120.,D);
  vec2 cu=p*.17+vec2(t*.05,0.)+.16*vec2(sin(p.y*.31+t*.7),sin(p.x*.27+t*.6));float red=texture2D(cel,cu/16.).r;vec3 c=mix(mar,cla,smoothstep(-.5,1.,w.y)*.45);
  c=mix(c,cla,(1.-smoothstep(.05,.075,red))*.75*cerca);
  c=mix(c,vec3(1.),smoothstep(.93,.96,w.y-red*.9)*.8*cerca);
  float esp=0.;for(int i=0;i<4;i++){float d=length(p-isl[i].xy)-isl[i].z;float o=sin(atan(p.y-isl[i].y,p.x-isl[i].x)*9.+t)*.35;c=mix(c,cla,(1.-smoothstep(0.,7.,d+o))*.7);esp=max(esp,1.-smoothstep(.9,1.,d+o));float q=d+o-2.6-sin(t*1.2)*.8;esp=max(esp,1.-smoothstep(.18,.26,abs(q)));}
  vec2 q=p-bar.xy;vec2 f=vec2(sin(bar.z),cos(bar.z));float a=dot(q,f),l=abs(dot(q,vec2(f.y,-f.x)));
  float an=1.7+max(0.,2.-a)*.13+sin(a*1.3+t*5.)*.12;float est=step(a,3.)*step(-26.,a);esp=max(esp,est*(1.-smoothstep(.0,.08,abs(l-an)-.32*smoothstep(-26.,0.,a))));
  c=mix(c,vec3(1.),esp*.95);
  vec3 vis=normalize(w-ojo);vec2 sd=normalize(s.xz),vd=normalize(vis.xz);float cam=smoothstep(.985,1.,dot(sd,vd));c=mix(c,luz,cam*step(.1,fract(red*3.+w.y))*.55*smoothstep(20.,90.,D));
  c=mix(c,hor,smoothstep(90.,330.,D));gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` })); mar.frustumCulled = false; E.add(mar);

// --- Nubes tipo cúmulo ---
let sem = 7; const az = () => (sem = sem * 16807 % 2147483647) / 2147483647;
const matN = new T.MeshToonMaterial({ color: 0xffffff, gradientMap: rampa, fog: false }), nubes = [];
function nube(x, y, z, s) { const g = G(E, x, y, z); g.userData.movil = 1; g.scale.setScalar(s); for (let i = 0; i < 15; i++) { const u = az() * 2 - 1, h = (1 - Math.abs(u)) * az(); const m = new T.Mesh(esf(3.2 + az() * 3 + h * 2, 14), matN); m.position.set(u * 15, h * 13, az() * 6 - 3); g.add(m); } nubes.push(g); }
[[-20, 4, -330, 2.3], [150, 6, -330, 2.6], [-120, 14, -230, 1.6], [-110, 9, -290, 2.6], [125, 4, -440, 2.2], [170, 10, -300, 2.5], [-110, 9, -400, 2.4], [150, 12, -440, 2.3], [-70, 10, -590, 2.5], [130, 10, -610, 2.8], [30, 6, -650, 1.5]].forEach(n => nube(...n));

// --- Barco ---
const barco = G(E), casco = G(barco); barco.userData.movil = 1;
{
  const n = 22, k = 10, pts = [], idx = [];
  for (let i = 0; i <= n; i++) { const u = i / n, z = (u - .45) * 11, an = 1.75 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + u * .84)), .62) * (u > .97 ? .35 : 1), top = 1.5 + Math.pow(Math.abs(u - .42) * 1.7, 2.4) * 1.7; for (let j = 0; j <= k; j++) { const a = Math.PI * j / k, fo = Math.pow(Math.sin(a), .7); pts.push(Math.cos(a) * an, top - fo * (top + .9 - u * u * .7), z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (let j = 1; j < k; j++) idx.push(0, j + 1, j);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals();
  M(casco, g, 0x9c5a2e, [], 0); 
  for (const l of [0, k]) { const p = []; for (let i = 0; i <= n; i++) { const q = (i * (k + 1) + l) * 3; p.push(V3(pts[q], pts[q + 1], pts[q + 2])); } M(casco, new T.TubeGeometry(new T.CatmullRomCurve3(p), 40, .16, 6), 0xffd24a, [], .04); const p2 = p.map(v => V3(v.x * .99, v.y - .62, v.z)); M(casco, new T.TubeGeometry(new T.CatmullRomCurve3(p2), 40, .09, 6), 0xcf1f2e, [], 0); }
  const cub = new T.Shape(); for (let i = 0; i <= 20; i++) { const u = i / 20, z = (u - .45) * 10.6, an = 1.62 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + u * .84)), .62); i ? cub.lineTo(an, z) : cub.moveTo(an, z); } for (let i = 20; i >= 0; i--) { const u = i / 20; cub.lineTo(-1.62 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + u * .84)), .62), (u - .45) * 10.6); }
  M(casco, new T.ShapeGeometry(cub).rotateX(Math.PI / 2), 0xd9a066, [0, 1.25, 0], 0);
  M(casco, caja(2.3, 1.5, 2.2), 0xfff3dc, [0, 2, -3.5]); M(casco, caja(2.7, .3, 2.6), 0xcf1f2e, [0, 2.9, -3.5]);
  for (const x of [-.6, .6]) M(casco, caja(.55, .55, .1), 0x7ecbf0, [x, 2.1, -2.36], .04);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) M(casco, new T.TorusGeometry(.26, .08, 6, 14), 0xffd24a, [s * 1.62, .72, -1.7 + i * 1.7], 0, [0, Math.PI / 2, 0]);
  // mascarón: un sol
  const f = G(casco, 0, 2.75, 6.5); M(f, cil(.16, .24, 2.2), 0x9c5a2e, [0, -.55, -.9], .05, [1.05, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; M(f, new T.ConeGeometry(.24, .62, 6), 0xff9a2e, [Math.cos(a) * .72, Math.sin(a) * .72, 0], .04, [0, 0, a - Math.PI / 2]); } M(f, esf(.56), 0xffd24a, [0, 0, .08], .05);
}
function vela(z, w, h, y, dibujo) {
  const g = new T.PlaneGeometry(w, h, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, v = p.getY(i) / h * 2; p.setZ(i, (1 - x * x) * (1 - v * v * .75) * w * .24); p.setX(i, p.getX(i) * (1 - v * .1)); } g.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const k = c.getContext('2d'), H = c.height; k.fillStyle = '#fff'; k.fillRect(0, 0, 512, H);
  k.strokeStyle = '#d9e2ec'; k.lineWidth = 5; for (let i = 1; i < 5; i++) { k.beginPath(); k.moveTo(i * 102.4, 0); k.lineTo(i * 102.4, H); k.stroke(); } k.strokeStyle = '#12233f'; k.lineWidth = 60 / w; k.strokeRect(0, 0, 512, H);
  if (dibujo) { k.translate(256, H * .54); // sombrero de paja
    k.fillStyle = '#12233f'; k.beginPath(); k.ellipse(0, 40, 176, 48, 0, 0, 7); k.fill(); k.beginPath(); k.ellipse(0, 30, 108, 128, 0, Math.PI, 0); k.fill(); k.fillStyle = '#f5c344'; k.beginPath(); k.ellipse(0, 38, 164, 37, 0, 0, 7); k.fill(); k.beginPath(); k.ellipse(0, 36, 96, 122, 0, Math.PI, 0); k.fill(); k.fillStyle = '#cf1f2e'; k.beginPath(); k.moveTo(-96, 36); k.lineTo(-93, 2); k.quadraticCurveTo(0, 30, 93, 2); k.lineTo(96, 36); k.quadraticCurveTo(0, 64, -96, 36); k.fill(); }
  const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; const m = new T.MeshToonMaterial({ map: x, gradientMap: rampa, side: T.DoubleSide });
  const v = M(barco, g, m, [0, y, z + .15], 0);
  for (const s of [1, -1]) M(barco, cil(.09, .09, w * (1.1 - s * .1), 8), 0x7a4524, [0, y + s * h / 2, z], .04, [0, 0, Math.PI / 2]); return v;
}
M(barco, cil(.13, .2, 9.6, 10), 0x7a4524, [0, 5.6, .2], .05); M(barco, cil(.11, .17, 7, 10), 0x7a4524, [0, 4.4, 3.5], .05); M(barco, cil(.1, .15, 6, 10), 0x7a4524, [0, 5, -3.4], .05);
const velas = [vela(.2, 5.2, 4, 5.4, 1), vela(.2, 3.6, 1.7, 8.7), vela(3.5, 3.9, 3, 5), vela(-3.4, 2.9, 2.3, 6)];
M(barco, cil(.55, .42, .6, 12), 0xd9a066, [0, 10, .2], .05);
const geoB = new T.PlaneGeometry(1.7, .85, 10, 1).translate(.85, 0, 0), bandera = new T.Mesh(geoB, new T.MeshBasicMaterial({ color: 0xcf1f2e, side: T.DoubleSide })); bandera.position.set(0, 11.1, .2); bandera.rotation.y = Math.PI / 2; barco.add(bandera); M(barco, cil(.05, .05, 1.6, 6), 0x7a4524, [0, 10.8, .2], 0);

// --- Islas ---
const mueve = [];
function tierra(x, z, r, h, verde = 0x3fae4c) { const g = G(E, x, 0, z), l = (pts, c) => { const q = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 26), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 3 + x) * .05 + Math.sin(a * 5) * .035; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); return M(g, q, c, [], .1); };
  l([[r * 1.02, -2], [r, .3], [r * .9, .9], [0, 1.1]], 0xf6dc9a); l([[r * .82, .6], [r * .8, h * .75], [r * .7, h], [0, h + .15]], verde); return g; }
function palma(g, x, y, z, h = 5, inc = .2) { const p = G(g, x, y, z); p.rotation.z = inc; const cu = new T.CatmullRomCurve3([V3(0, -.4, 0), V3(.25, h * .5, 0), V3(-.1, h, 0)]); M(p, new T.TubeGeometry(cu, 10, .22, 7), 0xa5653a, [], .05); const co = G(p, -.1, h, 0); co.userData.movil = 1; for (let i = 0; i < 7; i++) { const q = new T.SphereGeometry(1, 10, 6); q.scale(1.7, .16, .5); q.translate(1.55, 0, 0); const a = q.attributes.position; for (let j = 0; j < a.count; j++) a.setY(j, a.getY(j) - Math.pow(a.getX(j), 2) * .16 + .3); q.computeVertexNormals(); M(co, q, i % 2 ? 0x2b9a48 : 0x49bd55, [], .05, [0, i / 7 * 6.283, 0]); } mueve.push(t => co.rotation.z = Math.sin(t * 1.3 + x) * .07); }
function arbol(g, x, y, z, s = 1, c = 0x2f9a48) { M(g, cil(.2 * s, .28 * s, 1.5 * s, 7), 0x7a4524, [x, y + .7 * s, z], .04); M(g, new T.IcosahedronGeometry(1.2 * s, 2), c, [x, y + 2.2 * s, z], .06); M(g, new T.IcosahedronGeometry(.8 * s, 2), c, [x + .8 * s, y + 1.7 * s, z + .3], .06); }
function libro(g, w, h, d, c, pos, rot) { const b = G(g, ...pos); if (rot) b.rotation.set(...rot); M(b, caja(w, h * .16, d), c, [0, h * .42, 0]); M(b, caja(w, h * .16, d), c, [0, -h * .42, 0]); M(b, caja(w * .1, h, d), c, [-w * .47, 0, 0]); M(b, caja(w * .9, h * .7, d * .93), 0xfff6e0, [.02, 0, 0], 0); return b; }
{ // Ohralia: isla biblioteca
  const g = tierra(...islas[0], 2.4); let y = 2.5; [[9, 1.7, 6.4, 0xcf1f2e, .12], [8, 1.5, 5.8, 0x0b57a8, -.2], [7.2, 1.7, 5.4, 0xffb52e, .16], [6.2, 1.3, 4.8, 0x7b3fa0, -.1]].forEach(([w, h, d, c, r]) => { libro(g, w, h, d, c, [-1.5, y + h / 2, -1], [0, r, 0]); y += h; });
  const ab = G(g, -1.5, y + .9, -1); ab.userData.movil = 1; ab.rotation.x = .5; for (const s of [-1, 1]) { M(ab, caja(3.2, .22, 4), 0x12806a, [s * 1.55, .3, 0], .06, [0, 0, s * .22]); const pg = new T.PlaneGeometry(3, 3.7, 8, 1).rotateX(-Math.PI / 2), p = pg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin((p.getX(i) * s + 1.5) / 3 * Math.PI * .8) * .5); pg.computeVertexNormals(); M(ab, pg, 0xfffaf0, [s * 1.52, .45, 0], .04, [0, 0, s * .16]); }
  const hojas = []; for (let i = 0; i < 9; i++) { const h = M(E, new T.PlaneGeometry(.8, 1.05), 0xffffff, [], 0); h.userData.movil = 1; hojas.push(h); } mueve.push(t => { ab.position.y = y + 1 + Math.sin(t) * .25; hojas.forEach((h, i) => { const u = (t * .11 + i / 9) % 1; h.position.set(islas[0][0] - 1.5 + Math.sin(u * 9 + i) * (2 + u * 7), y + 1 + u * 14, islas[0][1] + Math.cos(u * 8 + i * 2) * (2 + u * 4)); h.rotation.set(t + i, t * .7 + i, 0); h.scale.setScalar(Math.sin(u * Math.PI)); }); });
  libro(g, 3.4, .9, 2.6, 0x12806a, [6.2, 2.7, 3.8], [0, .7, 0]); libro(g, 1.1, 4.6, 3.2, 0xcf1f2e, [5.4, 4.6, -2.5], [0, .3, .16]); palma(g, 8.6, 1.4, 1, 6, -.22); palma(g, -8.7, 1.8, 3, 5.4, .24); palma(g, -6.8, 2, -4, 7, .12); arbol(g, 3, 2.4, 5.5, .8); arbol(g, -5.6, 2.4, 5.3, .9, 0x49bd55);
}
{ // Agente: isla nivel de videojuego
  const g = tierra(...islas[1], 2.2, 0x58c04a), B = (x, y, z, c, s = 1.7) => M(g, caja(s, s, s), c, [x, y, z]);
  const pl = [[-7, 3.2], [-5.2, 3.2], [-3.4, 4.9], [-1.6, 6.6], [.2, 6.6], [2, 8.3], [3.8, 8.3], [5.6, 10], [7.3, 10]];
  pl.forEach(([x, y], i) => { B(x, y, 0, i % 2 ? 0xf08a3c : 0xffb52e); for (let k = y - 1.7; k > 2.6; k -= 1.7) B(x, k, 0, 0xb5582c); });
  M(g, cil(.1, .1, 5, 8), 0xffffff, [7.3, 13.3, 0], .05); const bn = M(g, caja(2, 1.3, .1), 0xcf1f2e, [6.2, 15, 0], .06); const mon = [2, 4, 7].map(i => M(g, cil(.6, .6, .18, 18).rotateX(Math.PI / 2), 0xffd24a, [pl[i][0], pl[i][1] + 2.3, 0], .06));
  const ag = G(g); [ag, bn, ...mon].forEach(o => o.userData.movil = 1); M(ag, new T.BoxGeometry(1.25, 1.15, 1.1), 0x2ec4e6, [0, .6, 0], .07); for (const s of [-.28, .28]) M(ag, caja(.2, .34, .06), 0x12233f, [s, .72, .58], 0); M(ag, cil(.04, .04, .6, 6), 0x12233f, [0, 1.4, 0], 0); M(ag, esf(.17, 10), 0xcf1f2e, [0, 1.75, 0], .04);
  mueve.push(t => { const u = t * .9 % 10.5, i = Math.min(7, u | 0), f = u < 8 ? Math.min(1, (u - i) * 1.35) : 1, a = pl[i], b = pl[i + 1]; ag.position.set(a[0] + (b[0] - a[0]) * f, Math.max(a[1] + (b[1] - a[1]) * f, 0) + .85 + Math.sin(f * Math.PI) * 1.5, 0); ag.rotation.y = .25 + (u > 8.4 ? Math.sin((u - 8.4) * 3) * 1.4 : 0); mon.forEach((m, k) => m.rotation.y = t * 2.5 + k); bn.rotation.y = Math.sin(t * 2) * .2; });
  arbol(g, -8, 2.2, 4, 1); arbol(g, 8.4, 2, 4, 1.1, 0x2f9a48); arbol(g, 2, 2.2, 6, .8); arbol(g, -3, 2.2, 6.2, .6); palma(g, -9.4, 1.6, -3, 6, .2);
}
{ // Experiencia: puerto con molinos
  const g = tierra(...islas[2], 2.6, 0x6fb24a);
  const casa = (x, z, w, h, c, r) => { const q = G(g, x, 2.6, z); q.rotation.y = r; M(q, caja(w, h, w * .9), 0xfff3dc, [0, h / 2, 0]); M(q, new T.ConeGeometry(w * .86, h * .75, 4).rotateY(Math.PI / 4), c, [0, h * 1.37, 0]); M(q, caja(w * .24, h * .5, .1), 0x7a4524, [0, h * .25, w * .46], .04); for (const s of [-1, 1]) M(q, caja(w * .18, w * .18, .1), 0xffe28a, [s * w * .3, h * .64, w * .46], .04); };
  const molino = (x, z, s, v) => { const q = G(g, x, 2.6, z); q.scale.setScalar(s); M(q, cil(1.35, 2.1, 7, 10), 0xfff3dc, [0, 3.5, 0]); M(q, new T.ConeGeometry(1.8, 2, 10), 0xcf1f2e, [0, 8, 0]); M(q, caja(1, 1.7, .2), 0x7a4524, [0, .9, 2], .04); const a = G(q, 0, 6.6, 1.9); a.userData.movil = 1; M(a, esf(.4, 10), 0x7a4524, [0, 0, .1]); for (let i = 0; i < 4; i++) { const p = G(a); p.rotation.z = i * Math.PI / 2; M(p, caja(.18, 5, .14), 0x7a4524, [0, 2.6, 0], .04); M(p, caja(1.25, 3.7, .08), 0xffffff, [.7, 3, 0], .05); } mueve.push(t => a.rotation.z = t * v); };
  molino(-5, -2, 1.3, .7); molino(4.5, -4, 1, -.9); molino(9, 1, .72, 1.1); casa(0, 3, 3.2, 2.6, 0xe5722e, .1); casa(4.8, 3.6, 2.7, 2.3, 0x0b57a8, -.3); casa(-5.4, 5, 2.6, 2.2, 0xcf1f2e, .4); casa(-.4, -4, 3, 3.2, 0x12806a, .2);
  arbol(g, -9.4, 2.4, 1, 1); arbol(g, 2.4, 2.6, 6.8, .7); arbol(g, 7.4, 2.4, 6, .9, 0x49bd55); for (let i = 0; i < 6; i++) { M(g, caja(2.4, .25, 1.2), 0xa5653a, [-2, 1.1, 13 + i * 1.3], .05); if (i % 2) for (const s of [-1, 1]) M(g, cil(.17, .17, 3, 8), 0x7a4524, [-2 + s * 1.2, .3, 13 + i * 1.3], .04); }
}
const matHaz = new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, fog: false }), matLuz = new T.MeshBasicMaterial({ color: 0xfff0a8, fog: false });
{ // Herramientas: el faro servidor
  const [x, z] = islas[3], g = G(E, x, 0, z); [[0, 0, 0, 7.5], [5.5, -.5, 2, 4], [-5.5, -.7, 2.5, 4.4], [2, -.6, 5.5, 3.6], [-2, -.5, -5, 4]].forEach(([a, b, c, r], i) => { const q = new T.IcosahedronGeometry(r, 1); q.scale(1, .5, 1); M(g, q, i ? 0x5d6a94 : 0x6f7ca8, [a, b, c], .1, [0, i, 0]); });
  for (let i = 0; i < 6; i++) { const r = 3.1 - i * .23; M(g, cil(r - .16, r, 2.5, 24), i % 2 ? 0xcf1f2e : 0xffffff, [0, 4.4 + i * 2.5, 0]); }
  const luces = new T.InstancedMesh(caja(.3, .3, .1), new T.MeshBasicMaterial(), 24), mt = new T.Matrix4(), cl = [C('#5dffa0'), C('#1f5b52'), C('#ffb52e')]; g.add(luces); for (let i = 0; i < 6; i++) { const r = 3.1 - i * .23; M(g, caja(2.7, 1.5, .3), 0x18204f, [0, 4.4 + i * 2.5, r - .06], .05); for (let k = 0; k < 4; k++) { luces.setMatrixAt(i * 4 + k, mt.makeTranslation(-.9 + k * .6, 4.6 + i * 2.5, r + .13)); } }
  M(g, cil(2.5, 2.5, .4, 24), 0x18204f, [0, 18.5, 0]); const lu = new T.Mesh(cil(1.2, 1.2, 1.9, 16), matLuz); lu.position.y = 19.7; g.add(lu); M(g, new T.ConeGeometry(2, 1.8, 20), 0xcf1f2e, [0, 21.6, 0]); M(g, esf(.3, 10), 0xffd24a, [0, 22.7, 0], .05);
  const hz = G(g, 0, 19.7, 0); for (const s of [0, Math.PI]) { const c = new T.Mesh(new T.CylinderGeometry(7, .8, 62, 24, 1, true).translate(0, 31, 0).rotateZ(-Math.PI / 2), matHaz); c.rotation.y = s; hz.add(c); }
  mueve.push(t => { hz.rotation.y = t * .45 + .5; for (let i = 0; i < 24; i++) luces.setColorAt(i, cl[Math.sin(t * (2 + i % 5) + i * 7) > .1 ? 0 : i % 7 ? 1 : 2]); luces.instanceColor.needsUpdate = true; });
}
{ // Gaviotas
  const as = []; for (let i = 0; i < 7; i++) { const b = G(E), al = [-1, 1].map(s => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, .3, 0, 0, -.3, s * 1.5, .1, -.2], 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); b.add(m); return m; }); as.push([b, al]); }
  mueve.push(t => as.forEach(([b, al], i) => { const a = t * .35 + i * .9, r = 9 + i * 1.7; b.position.set(barco.position.x + Math.cos(a) * r, 12 + i * .9 + Math.sin(t + i), barco.position.z - 6 + Math.sin(a) * r); b.rotation.y = -a; al.forEach((m, k) => m.rotation.z = (k ? 1 : -1) * Math.sin(t * 6 + i * 2) * .5); }));
}

// --- Fundir las piezas fijas de cada isla en una sola malla (cientos de dibujos menos por cuadro) ---
const matFijo = new T.MeshToonMaterial({ vertexColors: true, gradientMap: rampa, side: T.DoubleSide }), matBorde = new T.MeshBasicMaterial({ color: 0x12233f, side: T.BackSide });
{
  E.updateMatrixWorld(true); const grupos = new Map(), quitar = [];
  E.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || m.userData.movil || m.parent.userData.movil && m.parent.isMesh) return;
    const tin = !!m.userData.g, nub = m.material === matN; if (!tin && !nub && !(m.material.isMeshToonMaterial && !m.material.map)) return;
    if (tin && m.parent.material.map) return;
    let base = m.parent; while (base.parent !== E && !base.userData.movil) base = base.parent;
    const k = base.uuid + (tin ? 't' : nub ? 'n' : 'c'); if (!grupos.has(k)) grupos.set(k, { base, tin, nub, l: [] }); grupos.get(k).l.push(m); quitar.push(m);
  });
  const v = V3(), n = V3(), nm = new T.Matrix3(), mx = new T.Matrix4();
  grupos.forEach(({ base, tin, nub, l }) => {
    const P = [], N = [], K = [], inv = base.matrixWorld.clone().invert();
    l.forEach(m => { mx.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mx); const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, ix = g.index, c = m.material.color;
      for (let i = 0, t = ix ? ix.count : p.count; i < t; i++) { const j = ix ? ix.getX(i) : i; n.fromBufferAttribute(q, j); v.fromBufferAttribute(p, j); if (tin) v.addScaledVector(n, m.userData.g); v.applyMatrix4(mx); P.push(v.x, v.y, v.z); if (!tin) { n.applyMatrix3(nm).normalize(); N.push(n.x, n.y, n.z); if (!nub) K.push(c.r, c.g, c.b); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (!tin) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (K.length) g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    base.add(new T.Mesh(g, tin ? matBorde : nub ? matN : matFijo));
  });
  quitar.forEach(m => { for (const h of [...m.children]) if (!quitar.includes(h)) m.parent.add(h); m.removeFromParent(); });
}
mar.renderOrder = 1; cielo.renderOrder = 2; // lo tapado por islas y barco no se pinta dos veces

// --- Ruta: barco y cámara por parada ---
const ruta = new T.CatmullRomCurve3([[0, 0], [4, -43], [62, -119], [10, -199], [62, -273], [28, -400]].map(([x, z]) => V3(x, 0, z)), false, 'catmullrom', .5);
const paradas = [ // ojo, mira, lado libre (+1 derecha, -1 izquierda)
  [V3(17, 5.5, 20), V3(0, 5.6, 0), 1], [V3(4, 11, -8), V3(-6, 6.5, -58), -1], [V3(66, 12, -82), V3(73, 7, -134), 1], [V3(16, 12, -160), V3(-1, 6.5, -213), -1], [V3(62, 9, -240), V3(73, 10, -290), 1], [V3(38, 8, -370), V3(27, 6.5, -402), -1]];
const S = { p: V.meta, salto: 0, giro: 0 }, ojo = V3(), mira = V3(), tan = V3(), pt = V3(); let AW = 0, AH = 0, movil = false, rumbo = 0;
function tam() { AW = lienzo.clientWidth; AH = lienzo.clientHeight; movil = innerWidth <= 860; R.setSize(AW, AH, false); cam.aspect = AW / AH; cam.fov = movil ? 50 : 38; }
let anchoAnt = innerWidth; addEventListener('resize', () => { if (matchMedia('(pointer:coarse)').matches && innerWidth === anchoAnt) return; anchoAnt = innerWidth; tam(); }); tam();
const raton = { x: 0, y: 0, sx: 0, sy: 0 }; if (!V.quieto) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { raton.x = e.clientX / innerWidth - .5; raton.y = e.clientY / innerHeight - .5; } }, { passive: true });
document.getElementById('salto').onclick = () => { if (S.salto || S.giro) return; gsap.timeline({ onComplete: () => S.giro = 0 }).to(S, { salto: 9, duration: .75, ease: 'power2.out' }).to(S, { salto: 0, duration: .7, ease: 'power2.in' }).fromTo(S, { giro: 0 }, { giro: -.45, duration: .7, ease: 'power2.out' }, 0).to(S, { giro: .3, duration: .65 }, .7).to(S, { giro: 0, duration: .9, ease: 'elastic.out(1,.4)' }); };

const mz = (a, b, f) => a + (b - a) * f;
function cuadro(t, dt) {
  S.p = V.quieto ? Math.round(V.meta) : S.p + (V.meta - S.p) * (1 - Math.exp(-dt * (movil ? 5 : 3.2)));
  const i = Math.min(4, Math.max(0, S.p | 0)), u = Math.min(1, S.p - i), f = u * u * (3 - 2 * u), a = dia[i], b = dia[i + 1], A = paradas[i], B = paradas[i + 1];
  for (const k of ['arr', 'hor', 'luz']) uC[k].value.lerpColors(a[k], b[k], f); uM.mar.value.lerpColors(a.mar, b.mar, f); uM.cla.value.lerpColors(a.cla, b.cla, f); uC.s.value.lerpVectors(a.s, b.s, f).normalize(); uC.e.value = mz(a.e, b.e, f); uC.t.value = t;
  E.fog.color.copy(uC.hor.value); sol.color.copy(uC.luz.value); sol.intensity = mz(a.i, b.i, f); amb.intensity = mz(a.a, b.a, f); amb.color.lerpColors(C('#fff'), uC.hor.value, .35); matN.color.lerpColors(C('#fff'), uC.hor.value, mz(a.e, b.e, f) * .75 + .08);
  matHaz.opacity = Math.max(0, mz(a.e, b.e, f) - .1) * .32;
  ruta.getPoint((i + f) / 5, pt); ruta.getTangent((i + f) / 5, tan);
  const y = alto(pt.x, pt.z, t), dir = Math.atan2(tan.x, tan.z), hx = Math.sin(dir) * 4, hz = Math.cos(dir) * 4; rumbo = dir;
  barco.position.set(pt.x, y * .8 + .15 + S.salto, pt.z); barco.rotation.set(-Math.atan2(alto(pt.x + hx, pt.z + hz, t) - alto(pt.x - hx, pt.z - hz, t), 8) * .9 + S.giro, dir, Math.sin(t * .9) * .06 + (V.meta - S.p) * -.1, 'YXZ');
  uM.bar.value.set(pt.x, pt.z, dir, 0); velas.forEach((v, k) => v.scale.z = 1 + Math.sin(t * 1.7 + k) * .1);
  const p = geoB.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 3.2 - t * 7) * .2 * p.getX(k) / 1.7); p.needsUpdate = true;
  mueve.forEach(m => m(t)); nubes.forEach((n, k) => n.position.x += dt * .25 * (k % 2 ? 1 : .6));
  ojo.lerpVectors(A[0], B[0], f); mira.lerpVectors(A[1], B[1], f); ojo.y += Math.sin(f * Math.PI) * 9;
  if (movil) ojo.sub(mira).multiplyScalar(1.12).add(mira);
  raton.sx += (raton.x - raton.sx) * .05; raton.sy += (raton.y - raton.sy) * .05; ojo.x += raton.sx * 5 + Math.sin(t * .22) * 1.2; ojo.y += raton.sy * -2.5;
  cam.position.copy(ojo); const l = mz(A[2], B[2], f); 
  const inicio = Math.max(0, 1 - S.p); if (movil) cam.setViewOffset(AW, AH, 0, AH * mz(.2, -.24, inicio), AW, AH); else cam.setViewOffset(AW, AH, -l * AW * (AW < 1000 ? .25 : .22), -inicio * AH * .1, AW, AH);
  cam.lookAt(mira); cielo.position.copy(ojo); mar.position.set(Math.round(ojo.x / 3.5) * 3.5, 0, Math.round(ojo.z / 3.5) * 3.5 - 120); uM.ojo.value.copy(ojo);
  sol.position.copy(ojo).addScaledVector(uC.s.value.clone().setY(Math.max(.4, uC.s.value.y)).add(V3(0, 0, uC.s.value.z < 0 ? .9 : 0)), 100); sol.target.position.copy(ojo);
  R.render(E, cam);
}
let ant = 0; const T0 = 20;
if (location.hash === '#prueba') { window.cuadro = (p, t) => { V.meta = S.p = p; cuadro(t, 0); }; window.info = R.info; }
else if (V.quieto) { const f = () => cuadro(T0, 0); f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); }
else {
  // Subir todo a la gráfica de una vez, para que ninguna isla dé un tirón al aparecer
  const oc = []; E.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; oc.push(o); } }); cuadro(T0, 0); oc.forEach(o => o.frustumCulled = true);
  // Si el equipo no alcanza, baja la resolución de la escena; si eso no ayuda, la devuelve
  let previo = 0, suma = 0, n = 0, antes = 0, listo = false, ultimo = 0;
  const ajustar = v => { nitidez = v; R.setPixelRatio(v); };
  R.setAnimationLoop(ms => {
    const real = ms - previo; previo = ms;
    if (V.tapado && ms - ultimo < 48) { suma = n = 0; return; } // la ficha cubre casi toda la escena
    ultimo = ms; const s = ms / 1000, dt = Math.min(.05, s - ant); ant = s; cuadro(T0 + s, dt);
    if (listo || V.tapado || real > 250 || ms < 2500) return;
    suma += real; if (++n < 45) return; const media = suma / n; suma = n = 0;
    if (antes && media > antes * .9) { ajustar(nitidez / .8); listo = true; }
    else if (media > 21 && nitidez > 1.15) { antes = media; ajustar(nitidez * .8); }
    else { antes = 0; if (media <= 21 && ms > 20000) listo = true; }
  });
}
}
