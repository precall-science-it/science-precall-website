/* Small building blocks shared by the 3D objects */
import { Mesh, Vector3, SphereGeometry, CylinderGeometry, TubeGeometry, PlaneGeometry, Shape, CatmullRomCurve3, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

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

const lerp = (a, b, t) => a + (b - a) * t;
function slab(w, h, r) { const s = new Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
// a petal or leaf: grows up the y axis from 0, with a cupped middle and a tip that bends back
function petal(L, W) { const g = new PlaneGeometry(1, 1, 8, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, f = p.getY(i) + .5, w = W * sin(PI * f ** .72) ** .8 * (1 - f * .12) + .004; p.setXYZ(i, u * w, f * L, u * u * w * .5 - .1 * L * f * f + .02 * sin(f * 3)); } g.computeVertexNormals(); return g; }


export { PI, sin, cos, sqrt, abs, max, min, R, TAU, GOLD, SUN, WHITE, clamp, ease, spring, gloss, metal, ball, rod, v, fib, tube, lerp, slab, petal };
