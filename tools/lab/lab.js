/* The 3D objects of the home page. Every element with data-obj="atom" is a slot: its object is drawn over it and moves with it.
   Build: cd tools/lab && npm install && npm run build  (writes js/lab.js) */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Vector3, Vector2, Quaternion, DoubleSide, BackSide,
  SphereGeometry, TorusGeometry, CylinderGeometry, CapsuleGeometry, LatheGeometry, ExtrudeGeometry, TubeGeometry, BoxGeometry, PlaneGeometry, Shape,
  CatmullRomCurve3, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, DirectionalLight, PMREMGenerator, CanvasTexture, BufferAttribute,
  NeutralToneMapping, SRGBColorSpace,
} from 'three';

const { PI, sin, cos, sqrt, abs, max, min, random: R } = Math, TAU = PI * 2, GOLD = PI * (3 - sqrt(5));
const SUN = '#ffd000', WHITE = '#f4f6ff';
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = t => 1 - (1 - t) ** 3;
const spring = t => t >= 1 ? 1 : 1 - Math.exp(-5.5 * t) * cos(9 * t);
const gloss = (color, o) => new MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, ...o });
const metal = (color, o) => new MeshStandardMaterial({ color, metalness: 1, roughness: .12, ...o });
const ball = (r, m, seg = 40) => new Mesh(new SphereGeometry(r, seg, seg * .7 | 0), m);
const rod = (a, b, r, m) => { const d = new Vector3().subVectors(b, a), c = new Mesh(new CylinderGeometry(r, r, d.length(), 14), m); c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()); return c; };
const v = (x, y, z = 0) => new Vector3(x, y, z);
const fib = (i, n) => { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y); return v(r * cos(GOLD * i), y, r * sin(GOLD * i)); };
const tube = (pts, r, m, seg = 40) => new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), seg, r, 12), m);

/* Each maker returns a Group about 2 units tall, with tick(t, open, poke). open runs 0-1 as the object arrives; poke is 1 just after a tap. */
const MAKE = {
  atom() {
    const g = new Group(), core = new Group(), a = gloss(SUN), b = gloss('#2f5bff'), c = gloss(WHITE), n = 22;
    for (let i = 0; i < n; i++) { const s = ball(.155, [a, b, c][i % 3], 28); s.userData.p = fib(i, n).multiplyScalar(i % 4 ? .3 : .17); core.add(s); }
    g.add(core);
    const rings = [[0, .25], [PI / 3, -.2], [-PI / 3, .1]].map(([z, y], i) => {
      const o = new Group(); o.rotation.set(1.22, y, 0); const h = new Group(); h.rotation.z = z; h.add(o); g.add(h);
      o.add(new Mesh(new TorusGeometry(1.06, .02, 14, 150), metal('#dfe6ff', { roughness: .2 })));
      const e = new Group(); e.add(ball(.1, a)); e.children[0].position.x = 1.06;
      const tail = new Mesh(new TorusGeometry(1.06, .034, 12, 60, 1.1), gloss(SUN, { emissive: '#ffb300', emissiveIntensity: .5 })); tail.rotation.z = -1.1; e.add(tail); o.add(e);
      return { e, sp: 1.5 + i * .35 };
    });
    g.tick = (t, open, poke) => {
      core.rotation.set(t * .35, t * .5, 0); core.children.forEach((s, i) => s.position.copy(s.userData.p).multiplyScalar(1 + (1 - open) * 2.4 + poke * 1.1 + .03 * sin(t * 3 + i)));
      rings.forEach((r, i) => { r.e.rotation.z = t * r.sp + i * 2 + poke * 2; }); g.rotation.y = .25 * sin(t * .4);
    };
    return g;
  },

  cradle() {
    const g = new Group(), white = gloss(WHITE), chrome = metal('#eef2ff', { roughness: .05 }), W = .98, D = .4, T = .82, B = -.86, wire = metal('#e8edff', { roughness: .3 });
    for (const z of [-D, D]) g.add(tube([v(-W, B, z), v(-W, T - .22, z), v(-W + .05, T - .05, z), v(-W + .22, T, z), v(W - .22, T, z), v(W - .05, T - .05, z), v(W, T - .22, z), v(W, B, z)], .042, white, 120));
    const base = new Mesh(new ExtrudeGeometry(slab(2.3, 1.15, .16), { depth: .1, bevelSize: .03, bevelThickness: .03, bevelSegments: 5, curveSegments: 12 }), gloss('#0b2fc4', { roughness: .2 })); base.rotation.x = PI / 2; base.position.y = B + .02; g.add(base);
    const L = 1.12, r = .185, balls = [-2, -1, 0, 1, 2].map(i => { const p = new Group(); p.position.set(i * r * 2.01, T, 0); const s = ball(r, i === 2 ? gloss(SUN) : chrome, 56); s.position.y = -L; p.add(s); for (const z of [-D, D]) p.add(rod(v(0, 0, z), v(0, -L + r * .9, 0), .007, wire)); g.add(p); return p; });
    g.tick = (t, open, poke) => { const w = sin(t * 3.3), A = (.62 + poke * .35) * open; balls[4].rotation.z = max(0, w) * A; balls[0].rotation.z = min(0, w) * A; balls.slice(1, 4).forEach(b => { b.rotation.z = .012 * w; }); g.rotation.set(.16, -.5 + .12 * sin(t * .5), 0); };
    return g;
  },

  flask() {
    const g = new Group(), q = p => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), 72);
    const out = [[0, -.95], [.74, -.95], [.84, -.9], [.85, -.8], [.78, -.62], [.27, .32], [.23, .46], [.23, .84], [.29, .9], [.29, .95], [.24, .95]];
    const at = y => y < -.62 ? .77 : .77 - (y + .62) * .54; // inner radius
    const top = -.12, liq = [[0, -.89], [.7, -.89], [.785, -.84], [.79, -.78], [at(-.62) - .04, -.62], [at(top) - .035, top], [0, top]];
    const liquid = new Mesh(q(liq), gloss(SUN, { roughness: .12, emissive: '#ff9d00', emissiveIntensity: .12 })); g.add(liquid);
    const glass = o => new MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .16, roughness: .02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.6, depthWrite: false, ...o });
    const back = new Mesh(q(out), glass({ side: BackSide })), front = new Mesh(q(out), glass({ opacity: .2 })); back.renderOrder = 1; front.renderOrder = 3; g.add(back, front);
    const rim = new Mesh(new TorusGeometry(.265, .03, 14, 60), glass({ opacity: .6 })); rim.rotation.x = PI / 2; rim.position.y = .93; rim.renderOrder = 4; g.add(rim);
    const mats = [gloss(WHITE), gloss('#ff5a1f'), gloss('#2f5bff')];
    const mol = Array.from({ length: 7 }, (_, i) => { const m = new Group(), s = .085 + R() * .06; m.add(ball(s, mats[i % 3], 24)); for (const k of [-1, 1]) { const h = ball(s * .62, mats[(i + 1) % 3], 20); h.position.set(k * s * 1.05, -s * .8, 0); m.add(h); } m.userData = { o: i / 7, a: R() * TAU, s: .5 + R() * .5 }; g.add(m); return m; });
    const bub = Array.from({ length: 16 }, (_, i) => { const b = ball(.03 + R() * .035, new MeshBasicMaterial({ color: '#fff3c0' }), 12); b.userData = { o: R(), a: R() * TAU, r: R() * .85 }; g.add(b); return b; });
    g.tick = (t, open, poke) => {
      mol.forEach(m => { const u = m.userData, f = (t * .13 + u.o) % 1, y = lerp(top + .05, 1.55, f), s = clamp(f * 7) * clamp((1 - f) * 5) * open, w = y < .9 ? .1 : .1 + (y - .9) * (.8 + poke); m.position.set(cos(u.a + t * .3) * w, y, sin(u.a + t * .3) * w); m.rotation.set(t * u.s + u.a, t * .7, u.a); m.scale.setScalar(s * (1 + poke * .4) + .001); });
      bub.forEach(b => { const u = b.userData, f = (t * (.25 + u.o * .2) + u.o) % 1, y = lerp(-.8, top + .02, f), w = at(y) - .035, q = PI * (.12 + .76 * u.r) - g.rotation.y; b.position.set(cos(q) * w, y, sin(q) * w); b.scale.setScalar(clamp(f * 6) * clamp((1 - f) * 10) + .001); });
      g.rotation.set(.12, .3 * sin(t * .3), .05 * sin(t * .8) + poke * .15 * sin(t * 22)); 
    };
    return g;
  },

  butterfly() {
    const g = new Group(), dark = gloss('#0a1a3c', { roughness: .4 }), body = new Group();
    const film = (c, o) => gloss(c, { roughness: .25, iridescence: .9, iridescenceIOR: 1.6, side: DoubleSide, ...o });
    const th = new Mesh(new CapsuleGeometry(.085, .22, 10, 24), dark), ab = new Mesh(new CapsuleGeometry(.06, .55, 10, 24), dark), hd = ball(.085, dark, 24); th.position.y = .1; ab.position.y = -.34; hd.position.y = .34; body.add(th, ab, hd);
    for (const k of [-1, 1]) { body.add(tube([v(k * .03, .4, .02), v(k * .12, .62, .08), v(k * .3, .8, .1)], .011, dark, 24)); const tip = ball(.026, gloss(SUN), 14); tip.position.set(k * .3, .8, .1); body.add(tip); }
    g.add(body);
    const S = (f) => { const s = new Shape(); f(s); return s; }, ex = (s, d = .02, z = 0) => { const e = new ExtrudeGeometry(s, { depth: d, bevelSize: .014, bevelThickness: .012, bevelSegments: 4, curveSegments: 40 }); e.translate(0, 0, z); return e; };
    const fore = k => S(s => { const c = (x, y) => [x * k, y * k]; s.moveTo(.0, .04); s.bezierCurveTo(...c(.22, .5), ...c(.72, .98), ...c(1.12, .92)); s.bezierCurveTo(...c(1.26, .88), ...c(1.12, .5), ...c(1.0, .22)); s.bezierCurveTo(...c(.9, .02), ...c(.4, -.06), 0, -.02); });
    const hind = k => S(s => { const c = (x, y) => [x * k, y * k]; s.moveTo(0, -.02); s.bezierCurveTo(...c(.4, .02), ...c(.9, -.02), ...c(.92, -.3)); s.bezierCurveTo(...c(.94, -.62), ...c(.66, -.9), ...c(.46, -.86)); s.bezierCurveTo(...c(.26, -.8), ...c(.1, -.4), 0, -.12); });
    const edge = film('#08245c'), mid = film('#00c2c7'), lit = film(SUN, { iridescence: .3 }), wings = [];
    for (const k of [-1, 1]) {
      const w = new Group(); w.scale.x = k; w.position.x = k * .05; w.position.y = .08;
      for (const [f, z] of [[fore, .012], [hind, -.012]]) { const a = new Mesh(ex(f(1), .012, z), edge), b = new Mesh(ex(f(.8), .044, z - .016), mid); b.position.set(.045, f === fore ? .055 : -.05, 0); w.add(a, b); }
      for (const [x, y, r] of [[.62, .55, .085], [.8, .66, .055], [.72, .36, .05], [.52, -.42, .1], [.62, -.24, .045]]) { const d = new Mesh(new CylinderGeometry(r, r, .1, 32), lit); d.rotation.x = PI / 2; d.position.set(x, y, .018); w.add(d); }
      for (const [x, y] of [[1.0, .82], [1.06, .68], [1.03, .52], [.98, .37], [.84, -.36], [.8, -.52], [.7, -.67]]) { const d = ball(.024, gloss(WHITE), 12); d.position.set(x, y, .03); w.add(d); }
      wings.push(w); g.add(w);
    }
    g.tick = (t, open, poke) => { const sp = 2.6 + poke * 5, f = .3 + .5 * (sin(t * 3.1) * .5 + .5) + poke * .5 * sin(t * 24); wings[0].rotation.y = f + (1 - open) * .8; wings[1].rotation.y = -f - (1 - open) * .8; g.rotation.set(-.42, .35 * sin(t * .45), -.24 + .06 * sin(t * .9)); body.position.z = .02 * sin(t * sp); };
    return g;
  },

  flower() {
    const g = new Group(), head = new Group(), n = 340, seed = new InstancedMesh(new SphereGeometry(1, 12, 9), gloss('#ffffff', { roughness: .4 }), n), o = new Object3D(), c = new Color(), a = new Color('#3a1a06'), b = new Color('#a14a08'), y = new Color('#ffb400');
    for (let i = 0; i < n; i++) { const f = i / n, r = .47 * sqrt(f + .002), t = i * GOLD; o.position.set(r * cos(t), r * sin(t), .17 * (1 - f * f) + .05); o.scale.setScalar(.017 + .013 * f); o.scale.z *= 1.7; o.updateMatrix(); seed.setMatrixAt(i, o.matrix); seed.setColorAt(i, f < .55 ? c.lerpColors(a, b, f / .55) : c.lerpColors(b, y, (f - .55) / .45)); }
    const cup = ball(.47, gloss('#5a2a08', { roughness: .6 })); cup.scale.z = .3; head.add(seed, cup);
    const pg = petal(.56, .15), ring = (k, r, m, z, off, sc) => Array.from({ length: k }, (_, i) => { const h = new Group(), p = new Mesh(pg, m); h.rotation.z = (i + off) / k * TAU; p.position.set(0, r, z); p.scale.setScalar(sc * (.94 + R() * .12)); h.add(p); head.add(h); return p; });
    const P1 = ring(19, .42, gloss(SUN, { side: DoubleSide, roughness: .42, clearcoat: .5 }), .05, 0, 1), P2 = ring(19, .4, gloss('#ff9f0a', { side: DoubleSide, roughness: .45, clearcoat: .5 }), -.02, .5, 1.06);
    head.position.y = .42; head.scale.setScalar(.92); g.add(head);
    const green = gloss('#23a455', { side: DoubleSide, roughness: .45, clearcoat: .6 });
    g.add(tube([v(0, .4, -.12), v(.02, .05, -.2), v(-.04, -.5, -.1), v(.03, -1.12, 0)], .045, green));
    const lg = petal(.8, .24), leaf = [[1, -.52, -1.05], [-1, -.72, 1.0]].map(([, py, rz]) => { const l = new Mesh(lg, green); l.position.set(0, py, -.08); l.rotation.set(0, 0, rz); l.scale.setScalar(.85); g.add(l); return l; });
    g.tick = (t, open, poke) => { const s = .2 * (sin(t * .9) * .5 + .5); P1.forEach((p, i) => { p.rotation.x = 1.25 * (1 - open) + .16 + s * .5 + .04 * sin(t * 1.3 + i) + poke * .7; }); P2.forEach((p, i) => { p.rotation.x = 1.1 * (1 - open) + s * .3 + .04 * sin(t * 1.1 + i * 2) + poke * .4; }); head.rotation.set(-.16 + .06 * sin(t * .7), .4 * sin(t * .5), t * .05 + poke * .6); leaf[0].rotation.x = .1 * sin(t); leaf[1].rotation.x = .1 * sin(t + 1); g.rotation.z = .03 * sin(t * .8); };
    return g;
  },

  virus() {
    const g = new Group(), n = 64, o = new Object3D(), up = v(0, 1, 0), core = gloss('#ff3d6e', { roughness: .38 }), s = new Group();
    s.add(ball(.62, core, 64));
    const inst = (geo, m, k) => { const i = new InstancedMesh(geo, m, k); s.add(i); return i; }, st = inst(new CylinderGeometry(.018, .03, .24, 10), gloss('#ffd9e2'), n), hd = inst(new SphereGeometry(.058, 16, 12), gloss(SUN), n * 3), bp = inst(new SphereGeometry(.05, 14, 10), gloss('#d41446'), 150), q = new Quaternion();
    for (let i = 0; i < 150; i++) { o.position.copy(fib(i, 150)).multiplyScalar(.6); o.updateMatrix(); bp.setMatrixAt(i, o.matrix); }
    const pin = L => { for (let i = 0; i < n; i++) { const d = fib(i, n); q.setFromUnitVectors(up, d); o.quaternion.copy(q); o.scale.set(1, 1, 1); o.position.copy(d).multiplyScalar(.6 + .12 * L); o.updateMatrix(); st.setMatrixAt(i, o.matrix); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; o.position.set(cos(a) * .048, .6 + .25 * L, sin(a) * .048).applyQuaternion(q); o.updateMatrix(); hd.setMatrixAt(i * 3 + k, o.matrix); } } st.instanceMatrix.needsUpdate = hd.instanceMatrix.needsUpdate = true; }; pin(1); g.add(s);
    const am = gloss(WHITE), tipm = gloss('#2f5bff'), anti = Array.from({ length: 5 }, (_, i) => { const y = new Group(), T = [v(0, -.17), v(0, 0), v(-.12, .15), v(.12, .15)]; y.add(rod(T[0], T[1], .032, am), rod(T[1], T[2], .032, am), rod(T[1], T[3], .032, am)); T.forEach((p, k) => { const b = ball(k > 1 ? .05 : .034, k > 1 ? tipm : am, 16); b.position.copy(p); y.add(b); }); y.userData = { a: i / 5 * TAU, h: [-.45, .3, .55, -.2, .1][i] }; g.add(y); return y; });
    let was = 1;
    g.tick = (t, open, poke) => { s.rotation.set(t * .16, t * .3, 0); const L = clamp(open + poke * .5 + .03 * sin(t * 2.4), 0, 1.6); if (abs(L - was) > .004) { pin(L); was = L; } anti.forEach((y, i) => { const u = y.userData, a = u.a + t * .33, r = 1.13 + .06 * sin(t * 1.4 + i) + poke * .25; y.position.set(cos(a) * r, u.h + .06 * sin(t + i), sin(a) * r); y.quaternion.setFromUnitVectors(up, y.position.clone().multiplyScalar(-1).normalize()); y.scale.setScalar(open + .001); }); };
    return g;
  },
};
const lerp = (a, b, t) => a + (b - a) * t;
function slab(w, h, r) { const s = new Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
// a petal or leaf: grows up the y axis from 0, with a cupped middle and a tip that bends back
function petal(L, W) { const g = new PlaneGeometry(1, 1, 8, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, f = p.getY(i) + .5, w = W * sin(PI * f ** .72) ** .8 * (1 - f * .12) + .004; p.setXYZ(i, u * w, f * L, u * u * w * .5 - .1 * L * f * f + .02 * sin(f * 3)); } g.computeVertexNormals(); return g; }

/* A photo studio for the reflections: a dim room with bright soft boxes */
function studio(r) {
  const s = new Scene(), box = (w, h, x, y, z, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k, k, k * 1.02), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const wall = new SphereGeometry(20, 32, 24), n = wall.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const h = wall.attributes.position.getY(i) / 20, k = h < -.05 ? .1 + .12 * (h + 1) : .3 + .5 * h; col.set([k * .92, k * .97, k * 1.15], i * 3); }
  wall.setAttribute('color', new BufferAttribute(col, 3)); s.add(new Mesh(wall, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  box(7, 5, -5, 7, 5, 5.5); box(2, 9, 8, 1, 3, 4); box(9, 2, 0, -8, 4, .7); box(3, 7, -9, 0, -3, 2.5); box(5, 5, 4, 8, -6, 3);
  const g = new PMREMGenerator(r), t = g.fromScene(s, .02).texture; g.dispose(); return t;
}

window.Lab = function (cv, { slots, still, ratio } = {}) {
  let r; try { r = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!still }); } catch (e) { return null; }
  const calm = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
  r.toneMapping = NeutralToneMapping; r.toneMappingExposure = 1.22; r.outputColorSpace = SRGBColorSpace; r.setClearColor(0, 0);
  let dpr = ratio || min(devicePixelRatio || 1, innerWidth < 760 ? 1.6 : 1.75);
  const scene = new Scene(), cam = new PerspectiveCamera(18, 1, .1, 60), DIST = 12, sun = new DirectionalLight('#ffffff', 1.9); sun.position.set(-3, 5, 6); scene.add(sun); scene.environment = studio(r); cam.position.z = DIST;
  const dot = document.createElement('canvas'); dot.width = dot.height = 128; const x = dot.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.5, 'rgba(0,0,0,.24)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const shadeTex = new CanvasTexture(dot);
  const items = (slots || [...document.querySelectorAll('[data-obj]')]).map(el => ({ el, kind: el.dataset.obj, open: calm ? 1 : 0, poke: 0, drag: 0, vx: 0, lx: 0, tilt: 0 }));
  const build = it => { it.g = new Group(); it.o = MAKE[it.kind](); it.g.add(it.o); it.w = new Group(); it.w.add(it.g); it.s = new Mesh(new PlaneGeometry(2.3, .5), new MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false, opacity: .75 })); it.s.position.set(0, -1.24, -.6); it.s.renderOrder = -1; it.w.add(it.s); it.w.visible = false; scene.add(it.w); };
  const ptr = { x: 0, y: 0, X: 0, Y: 0 }; let T = 1.2, last = 0, raf = 0, W = 0, H = 0, slow = 0;
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w !== W || h !== H) { W = w; H = h; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  function draw(dt) {
    size(); T += dt; const top = cv.getBoundingClientRect().top, vh = 2 * DIST * Math.tan(cam.fov * PI / 360), u = vh / H; let any = false;
    ptr.x = lerp(ptr.x, ptr.X, min(1, dt * 4)); ptr.y = lerp(ptr.y, ptr.Y, min(1, dt * 4));
    for (const it of items) {
      const b = it.el.getBoundingClientRect(), y = b.top - top + b.height / 2, seen = b.bottom - top > -60 && b.top - top < H + 60 && b.width > 0;
      if (!seen) { if (it.w) it.w.visible = false; if (!calm) it.open = 0; continue; }
      if (!it.w) build(it); any = true; it.w.visible = true;
      if (!calm && y < H * .94) it.open = min(1, it.open + dt / 1.5);
      it.poke = max(0, it.poke - dt / 1.1); if (!it.hold) { it.drag += it.vx * dt; it.vx *= Math.exp(-dt * 2.4); if (abs(it.vx) < .3) it.drag = lerp(it.drag, Math.round(it.drag / TAU) * TAU, min(1, dt * 1.6)); }
      const k = min(b.width, b.height) * u / 2.45, sc = k * (calm ? 1 : max(.001, spring(it.open))), p = (y - H / 2) / H;
      it.w.position.set((b.left + b.width / 2 - W / 2) * u, (H / 2 - y) * u, 0); it.w.scale.setScalar(sc);
      it.g.rotation.set((calm ? 0 : ptr.y * .22) + p * .7, it.drag + (calm ? 0 : ptr.x * .32) + (1 - ease(it.open)) * -2.6, 0); it.g.position.y = calm ? 0 : .035 * sin(T * 1.2);
      it.o.tick(T, ease(it.open), it.poke > 0 ? ease(it.poke) * (it.poke < .85 ? 1 : (1 - it.poke) / .15) : 0); it.s.material.opacity = .75 * clamp(1 - abs(p) * 1.2);
    }
    r.render(scene, cam); return any;
  }
  function frame(ms) { raf = 0; const gap = (ms - last) / 1000, dt = min(.05, gap || .016); last = ms; const any = draw(calm ? 0 : dt);
    if (gap > .034 && gap < .2) { if (++slow > 40 && dpr > 1) { dpr = max(1, dpr - .3); slow = 0; W = 0; } } else slow = max(0, slow - 1); // slower phones get fewer pixels, not fewer frames
    if (any && !calm && !document.hidden) raf = requestAnimationFrame(frame); }
  const kick = () => { if (!raf) raf = requestAnimationFrame(t => { last = t - 16; frame(t); }); };
  if (still) return { draw(t) { T = t; draw(0); }, items };
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); document.addEventListener('visibilitychange', kick);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('lab-on'); });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { ptr.X = e.clientX / innerWidth * 2 - 1; ptr.Y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  if (!calm) items.forEach(it => { // drag to turn, tap to set it off
    let moved = 0; it.el.addEventListener('pointerdown', e => { it.hold = true; it.lx = e.clientX; moved = 0; it.el.setPointerCapture(e.pointerId); });
    it.el.addEventListener('pointermove', e => { if (!it.hold) return; const d = e.clientX - it.lx; it.lx = e.clientX; moved += abs(d); it.drag += d * .011; it.vx = lerp(it.vx, d * .011 / .016, .4); });
    const end = e => { if (!it.hold) return; it.hold = false; if (moved < 6 && e.type === 'pointerup') { it.poke = 1; it.vx = 0; } kick(); }; it.el.addEventListener('pointerup', end); it.el.addEventListener('pointercancel', end);
  });
  kick(); return { kick };
};
