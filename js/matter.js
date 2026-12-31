/* Matter: one cloud of particles that forms a different science object for every topic.
   Usage: const m = Matter(canvas, {shape:'atom', x:.4, y:0, s:.7, ink:'#fff', accent:'#ffd21f'});  m.to('heart');  m.burst();
   Plain WebGL, no library. Returns null when WebGL is not available, and the page works without it. */
(function () {
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, sqrt, pow, max, min, random: R, floor, acos } = Math;
  const G = PI * (3 - sqrt(5));
  const rot = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
  const lerp = (a, b, t) => a + (b - a) * t;
  // A part is [weight, f(u, v, w, t)]: u v w are random 0-1, t runs 0-1 through the part's points.
  // f returns [x, y, z, tone, phase]. tone 0 = ink, 1 = accent, below 0 = fainter. phase 0-1 = light runs along it.
  const sph = (u, v) => { const z = 2 * u - 1, r = sqrt(1 - z * z); return [r * cos(v * TAU), z, r * sin(v * TAU)]; };
  const fib = (i, n) => { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y); return [r * cos(G * i), y, r * sin(G * i)]; };
  const ball = (w, c, r, tone = 0, ph = -1) => [w, (u, v) => { const p = sph(u, v); return [c[0] + p[0] * r, c[1] + p[1] * r, c[2] + p[2] * r, tone, ph]; }];
  const line = (w, a, b, j = .008, tone = 0, ph) => [w, (u, v, q, t) => [lerp(a[0], b[0], t) + (u - .5) * j * 2, lerp(a[1], b[1], t) + (v - .5) * j * 2, lerp(a[2], b[2], t) + (q - .5) * j * 2, tone, ph ? t : -1]];
  const clump = (w, n, spread, r, half) => Array.from({ length: n }, (_, i) => { const p = fib(i, n), k = i % 5 ? 1 : .45; return ball(w / n, p.map(c => c * spread * k), r, half && i % 2 ? 1 : 0); });
  const lathe = (w, prof, tone = 0, ph) => [w, (u, v) => { const [r, y] = prof(u), a = v * TAU; return [r * cos(a), y, r * sin(a), tone, ph ? u : -1]; }];

  // Outline drawings (100 x 100 box, y down) turned into softly inflated bodies
  function drawing(d, { depth = .2, scale = 1, line: L = .34, accent, mirror } = {}) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
    const len = p.getTotalLength(), N = 520, edge = Array.from({ length: N + 1 }, (_, i) => { const q = p.getPointAtLength(len * i / N); return [q.x, q.y]; });
    const cv = document.createElement('canvas'), W = cv.width = cv.height = 220, c = cv.getContext('2d', { willReadFrequently: true }), inside = [];
    c.scale(W / 100, W / 100); c.fill(new Path2D(d)); const D = c.getImageData(0, 0, W, W).data;
    for (let i = 0; i < W * W; i++) if (D[i * 4 + 3] > 127) inside.push(i);
    const near = (x, y) => { let m = 1e9; for (let i = 0; i < N; i += 3) { const e = edge[i], a = (e[0] - x) ** 2 + (e[1] - y) ** 2; if (a < m) m = a; } return sqrt(m) / 50; };
    const put = (x, y, z, t, ph) => { let X = (x - 50) / 50 * scale; if (mirror && R() < .5) X = -X; return [X, (50 - y) / 50 * scale, z * scale, t, ph]; };
    return [[L, (u, v, w, t) => { const i = floor(t * N), f = t * N - i, a = edge[i], b = edge[min(N, i + 1)], j = abs(a[0] - b[0]) > 8 ? 0 : f; return put(lerp(a[0], b[0], j) + (u - .5) * .9, lerp(a[1], b[1], j) + (v - .5) * .9, (w - .5) * .03, 0, t); }],
      [1 - L, (u, v) => { const i = inside[floor(R() * inside.length)], x = (i % W + u) * 100 / W, y = (floor(i / W) + v) * 100 / W;
        const n = near(x, y), z = depth * sqrt(min(1, n * 3.2)) * (R() < .5 ? -1 : 1); return put(x, y, z, accent ? accent(x, y, n) : -.35, -1); }]];
  }
  // Any word, drawn with the page's own font
  function word(s) {
    const c = document.createElement('canvas'), W = c.width = 640, H = c.height = 300, x = c.getContext('2d', { willReadFrequently: true });
    let f = 260; x.textAlign = 'center'; x.textBaseline = 'middle';
    do { x.font = `800 ${f}px "Anek Devanagari", sans-serif`; f -= 8; } while (x.measureText(s).width > W - 30 && f > 40);
    x.fillText(s, W / 2, H / 2 + f * .05);
    const D = x.getImageData(0, 0, W, H).data, pts = [];
    for (let i = 0; i < H; i += 2) for (let j = 0; j < W; j += 2) if (D[(i * W + j) * 4 + 3] > 120) pts.push([j, i]);
    if (!pts.length) pts.push([W / 2, H / 2]);
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (const [a, b] of pts) { x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, b); y1 = max(y1, b); }
    const q = min(2.3 / (x1 - x0 + 2), 1.5 / (y1 - y0 + 2)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; // every word fills the same space
    return [[1, (u, v, w) => { const p = pts[floor(R() * pts.length)]; return [(p[0] + u * 2 - mx) * q, (my - p[1] - v * 2) * q, (w - .5) * .16, w > .9 ? 1 : 0, p[0] / W]; }]];
  }
  const LAND = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAfAP8DAAAAAAAAAAAAAAAAAAAAAADo//z//wcAAAAAAAACAAAAAAAAAAAAhvvw//8PAPABAAAAwAMAAAAAAAAAwADkw////wEABAAAAABgAAAAAAAAAADAUT8A/v8PAAAAAAwA/j8AuAEAAAAAcBHtDcD/fwAAAAAwAPz/fwMAABCAAQD5w/wD8P8FAAAMAIL7//////9/AP//////////////B/D/SAAAAAAAQID//////////////x8AKAAEAAAAAAAA8///////////////YCgAAAAAAAAAAADw/////wEs4AEAAHz+////////////gL////8HeAAcAADg5///////////9ADgAf7/f4AnAAAAAH78////////H0QAAAiA//8f8AcAAIBB4////////38ADwAQAOD//5//AQAAHAT/////////A3AAAAAA/v//+T8AAGDz//////////8DAQAAAMD/////AwAAsP//////////LwAAAAAA6P///2IAAAD+//////////8CAAAAAAD///8/CAAA4P//////////JwAAAAAA8P///wYAAAD+/unz/////z8AAAAAAAD///8HAAAA/pgPPP//////MQAAAAAA8P//PwAAAMBD9v7n/////wcBAAAAAAD///8AAAAAPkD7f/7///8hEAAAAAAA4P//DwAAAIDhAv/n////f8YAAAAAAAD8//8AAAAA+AdE//////8jDwAAAAAAgP//AwAAAMD/APD/////PxgAAAAAAADw/x8AAAAA/n/v//////8HAAAAAAAAAPwDAgAAAOD////7////fwAAAAAAAACgHyAAAACA//9/f/7///8DAAAAAAAAAPQBAAAAAPj//+cv+P//PwAAAAAAAAAAHjAAAADA/////g/+//8EAAAAAAAAAOBhCAAAAP7//99/4D//AAAAAAAAAAAAPAMEAADA////+Qf84BcAAAAAAAAAAAA/AAAAAPz//58fgAf+QAAAAAAAAAAAAA8AAADg////ewA4gA8EAAAAAAAAAADAAAAAAPz//38BgAP4QQAAAAAAAAAAAAgPAADA////zwAwgAwQAAAAAAAAAAAA9Q8AAPj///8HAAVIAAAAAAAAAAAAAID/AQAA////fwBAAAAQAAAAAAAAAAAA+P8AAGDh//8DAAA0GAAAAAAAAAAAAID/HwAAAPj/HwAAgMIBAAAAAAAAAAAA/P8BAACA//8AAAAYXgAAAAAAAAAAAMD/fwAAAPz/BwAAAOOBAQAAAAAAAAAA/P8/AACA/z8AAABgbtQBAAAAAAAAAOD//w8AAPD/AwAAAAQIeAAAAAAAAAAA/P//AQAA/z8AAACAA4APAQAAAAAAAID//w8AAPD/AwAAAAARsEAAAAAAAAAA+P9/AAAA/j8AAAAAAAAAAAAAAAAAAAD//wcAAPD/QwAAAACAIwAAAAAAAAAA8P9/AAAA/z8EAAAAAD8GIAAAAAAAAAD8/wMAAPD/cQAAAAD4ZwAAAAAAAAAAgP8/AAAA/w8HAAAAgP8HAAAAAAAAAAD4/wMAAOD/MAAAAAD//wEBAAAAAAAAgP8PAAAA/g8DAAAA+P8fAAAAAAAAAAD4PwAAAOB/EAAAAID//wMAAAAAAAAAgP8DAAAA/AMAAAAA+P9/AAAAAAAAAAD8HwAAAMA/AAAAAID//wcAAAAAAAAAwP8BAAAA+AEAAAAA8P9/AAAAAAAAAAD8DwAAAIAPAAAAAAAP/gMAAAAAAAAAwB8AAAAAAAAAAAAAEIAfAAEAAAAAAAD+AwAAAAAAAAAAAAAA8AEgAAAAAAAA4AcAAAAAAAAAAAAAAAAAAAYAAAAAAABeAAAAAAAAAAAAAAAAwAAwAAAAAAAAwAMAAAAAAAAAAAAAAAAIgAEAAAAAAAAeAAAAAAAAAAAAAAAAAAAMAAAAAAAA4AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAABAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAB4AEDwn/8HAAAAAAAAAAAwAAAAAACA/P/h/////w8AAAAAAAAAwAcAAAD4////z///////PwAAAAAAHALwAACA//////////////8HAADw/y///wMAAP7/////////////HwAA+P///38AAID///////////////8AAPL/////BwAO////////////////DwAA8P////8HEPD//////////////z8AAOD/////////////////////////HwDgPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
  let land;
  const isLand = (lon, lat) => { land = land || Uint8Array.from(atob(LAND), c => c.charCodeAt(0)); const i = min(89, floor((90 - lat) / 2)) * 180 + min(179, floor((lon + 180) / 2)); return land[i >> 3] >> (i & 7) & 1; };

  function bucky() {
    const f = (1 + sqrt(5)) / 2, V = [];
    [[0, 1, 3 * f], [1, 2 + f, 2 * f], [f, 2, 2 * f + 1]].forEach(b => { for (let s = 0; s < 8; s++) { const q = b.map((c, i) => s >> i & 1 ? -c : c); if (b[0] === 0 && s & 1) continue; for (let k = 0; k < 3; k++) V.push([q[k], q[(k + 1) % 3], q[(k + 2) % 3]]); } });
    const r = .92 / sqrt(1 + 9 * f * f), P = V.map(v => v.map(c => c * r)), E = [];
    V.forEach((a, i) => V.forEach((b, j) => { if (j > i && abs((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 - 4) < .1) E.push([i, j]); }));
    return [...P.map((p, i) => ball(.55 / 60, p, .062, i % 3 ? 0 : 1)), ...E.map(([i, j]) => line(.45 / E.length, P[i], P[j], .01))];
  }
  function lattice() {
    const o = [], g = [-.62, 0, .62];
    g.forEach((x, i) => g.forEach((y, j) => g.forEach((z, k) => {
      o.push(ball(.024, [x, y, z], .125, (i + j + k) % 2));
      if (i < 2) o.push(line(.0055, [x, y, z], [g[i + 1], y, z])); if (j < 2) o.push(line(.0055, [x, y, z], [x, g[j + 1], z])); if (k < 2) o.push(line(.0055, [x, y, z], [x, y, g[k + 1]]));
    }))); return o;
  }
  function table() {
    const o = [], cell = (c, r) => { const x = (c - 9.5) * .122, y = (4.6 - r) * .15, z = .05 * sin(c * 1.7 + r * 2.3), t = c === 18 || c === 1 ? 1 : 0;
      o.push([.7, (u, v, w) => { const s = floor(w * 4), a = (u - .5) * .096, e = .048; return [x + (s < 2 ? a : s === 2 ? e : -e), y + (s < 2 ? (s ? .06 : -.06) : a * 1.25), z, t, -1]; }], [.3, (u, v) => [x + (u - .5) * .09, y + (v - .5) * .11, z, t ? 1 : -.62, -1]]); };
    for (let r = 1; r < 8; r++) for (let c = 1; c < 19; c++) if (r > 3 || c < 3 && (r > 1 || c < 2) || c > 12 && r > 1 || c === 18) cell(c, r);
    for (let r = 0; r < 2; r++) for (let c = 4; c < 18; c++) cell(c, 8.5 + r);
    return o;
  }
  const fernPts = n => { let x = 0, y = 0; const o = []; for (let i = 0; i < n + 20; i++) { const r = R();
    [x, y] = r < .015 ? [0, .16 * y] : r < .85 ? [.85 * x + .04 * y, -.04 * x + .85 * y + 1.6] : r < .925 ? [.2 * x - .26 * y, .23 * x + .22 * y + 1.6] : [-.15 * x + .28 * y, .26 * x + .24 * y + .44]; if (i > 19) o.push([x, y]); } return o; };
  let fern;

  // name: [parts, spin (1 = turns fully, 0 = sways), motion [beat, swim, flap, ripple], tilt]
  const SHAPES = {
    atom: () => [[...clump(.24, 16, .15, .085, 1), ...[0, 1, 2].flatMap(i => { const a = i * PI / 3, pt = (th, r = .98) => { const [y, z] = rot(r * sin(th), 0, 1.15); const [X, Y] = rot(r * cos(th), y, a); return [X, Y, z]; };
      return [[.19, (u, v, w, t) => { const p = pt(t * TAU, .98 + (u - .5) * .025); return [...p, 0, t]; }], ball(.045, pt(1 + i * 2.1), .062, 1)]; })], 0, , .1],
    motion: () => { const o = [], T = .62; [-.36, .36].forEach(z => { o.push(line(.05, [-.95, T, z], [.95, T, z], .014)); [-.95, .95].forEach(x => o.push(line(.045, [x, T, z], [x, -.8, z], .014))); });
      [-.95, .95].forEach(x => o.push(line(.03, [x, T, -.36], [x, T, .36], .014)));
      o.push([.12, (u, v) => [(u - .5) * 2.1, -.82, (v - .5) * .95, -.4, -1]]);
      for (let i = 0; i < 5; i++) { const x = (i - 2) * .27; let c = [x, -.38, 0]; if (i === 4) { c = [x + .92 * sin(.75), T - 1 * cos(.75), 0]; } o.push(ball(.09, c, .134, i === 4 ? 1 : 0)); [-.36, .36].forEach(z => o.push(line(.014, [x, T, z], c, .004, -.2))); } return [o, 0, , .16]; },
    sound: () => [[[.86, (u, v) => { const r = sqrt(u) * 1.15, a = v * TAU; return [r * cos(a), 0, r * sin(a), r < .16 ? 1 : -.1 - r * .3, r / 1.2]; }], ball(.14, [0, .02, 0], .13, 1)], 1, [0, 0, 0, 1], .62],
    light: () => [[[.34, (u, v, w) => { const a = v * TAU, r = .17 + .25 * u; return [r * cos(a + .1 * sin(a * 24)), r * sin(a), .62 - .25 * u * u, abs(sin(a * 18)) > .45 ? 1 : 0, 1 - u]; }], [.07, (u, v, w, t) => { const a = t * TAU; return [.43 * cos(a), .43 * sin(a), .5, 0, -1]; }],
      [.2, (u, v) => { const p = sph(u, v); return [p[0] * .72, p[1] * .72, p[2] * .72 - .1, -.62, -1]; }],
      ...[1, -1].flatMap(s => { const lid = t => { const x = -1.12 + 2.24 * t; return [x, s * (s > 0 ? .56 : .44) * pow(sin(PI * t), .8), .55 - .5 * x * x]; };
        return [[.12, (u, v, w, t) => { const p = lid(t); return [p[0], p[1] + (u - .5) * .035, p[2], 0, t]; }], [s > 0 ? .1 : .05, (u, v, w) => { const k = floor(v * 17 + 1) / 18, p = lid(k), l = u * (s > 0 ? .26 : .12); return [p[0] + (k - .5) * l * 1.3, p[1] + s * l, p[2] + l * .5, 0, -1]; }]]; })], 0, , 0],
    heat: () => [[...drawing('M52 3C57 24 82 38 82 65C82 85 67 98 50 98C32 98 18 85 18 66C18 51 27 43 30 28C37 35 40 43 40 51C48 38 54 22 52 3Z', { depth: .34, scale: 1.05, line: .24, accent: (x, y) => { const h = (96 - y) / 46, k = 17 * pow(max(0, sin(PI * pow(max(0, min(1, h)), .6))), .8); return h > 0 && h < 1 && abs(x - 51 - 5 * sin(h * 4)) < k ? 1 : -.25; } }).map(([w, f], i) => [w, (...a) => { const p = f(...a); if (i) p[4] = (p[1] + 1) / 2.2; return p; }]),
      [.05, (u, v) => { const a = v * TAU, r = .7 * sqrt(u); return [r * cos(a), -1.04, r * sin(a), -.5, -1]; }]], 0, [0, 1, 0, 0], .06],
    electricity: () => { const o = [[.3, (u, v, w) => { const s = floor(w * 4), a = (v - .5) * .26, x = (u - .5) * .92; return [x, s < 2 ? a : (s - 2.5) * .26, s < 2 ? (s - .5) * .26 : a, x > 0 ? 1 : 0, -1]; }]];
      for (let p = 0; p < 10; p++) [.62, .92, 1.25].forEach(L => o.push([.7 / 30, (u, v, w, t) => { const th = .25 + t * (PI - .5), r = L * sin(th) ** 2 + .1, a = p * TAU / 10; return [r * cos(th) * 1.35, r * sin(th) * cos(a), r * sin(th) * sin(a), -.1, 1 - t]; }])); return [o, 1, , .25]; },
    radiation: () => [[...clump(.42, 26, .3, .115, 1), ...Array.from({ length: 34 }, (_, i) => { const d = fib(i, 34); return [.58 / 34, (u, v, w, t) => { const r = .5 + .72 * t, k = .035 * sin(t * 34); return [d[0] * r + d[2] * k, d[1] * r + k * .7, d[2] * r - d[0] * k, i % 3 ? 0 : 1, t]; }]; })], 1, , .2],
    table: () => [table(), 0, , .28],
    metals: () => [lattice(), 1, , .42],
    acids: () => { const pr = u => u < .3 ? [.17, .95 - u * 1.6] : [.17 + (u - .3) * .74, .47 - (u - .3) * 1.8]; return [[lathe(.4, pr, -.15), [.06, (u, v, w, t) => [.2 * cos(t * TAU), .95 + (u - .5) * .03, .2 * sin(t * TAU), 0, -1]], [.1, (u, v) => { const r = .69 * sqrt(u), a = v * TAU; return [r * cos(a), -.79, r * sin(a), 0, -1]; }],
      [.3, (u, v, w) => { const y = -.78 + .62 * w, r = (.67 - (y + .78) * .41) * sqrt(u); return [r * cos(v * TAU), y, r * sin(v * TAU), 1, w]; }], [.06, (u, v) => { const r = .42 * sqrt(u); return [r * cos(v * TAU), -.16, r * sin(v * TAU), 1, -1]; }], ...[[.1, -.5, .2, .07], [-.2, -.35, .1, .05], [.05, 0, 0, .06], [-.04, .28, .03, .045], [.05, .62, 0, .05], [-.05, 1.12, 0, .06], [.1, 1.32, .02, .04]].map(b => ball(.0115, b.slice(0, 3), b[3], 0))], 1, , .15]; },
    carbon: () => [bucky(), 1, , .2],
    butterfly: () => [[...drawing('M52 48C56 30 74 8 92 10C100 12 98 34 86 46C78 53 62 54 52 50ZM52 51C62 55 80 56 84 66C88 80 76 94 66 88C58 82 53 66 52 52Z', { depth: .015, mirror: 1, scale: 1.05, line: .4, accent: (x, y, n) => n < .045 ? 0 : ((x - 84) ** 2 + (y - 24) ** 2 < 42 || (x - 72) ** 2 + (y - 76) ** 2 < 30) ? 1 : sin(Math.atan2(y - 50, x - 50) * 26) > .7 ? 0 : -.55 }).map(p => [p[0] * .88, p[1]]), [.08, (u, v, w) => { const p = sph(u, v); return [p[0] * .045, p[1] * .4 - .04, p[2] * .06, 1, -1]; }], ...[1, -1].map(s => [.02, (u, v, w, t) => [s * (.02 + .22 * t * t), .34 + .34 * t, 0, 0, t]])], 0, [0, 0, .75, 0], -.35],
    fish: () => [[...drawing('M6 50C14 36 30 28 48 30C52 20 62 16 70 18C66 24 66 30 68 35C76 39 82 44 86 45C90 38 95 32 99 30C96 40 95 46 95 50C95 54 96 60 99 70C95 68 90 62 86 55C80 58 74 62 66 65C64 72 58 77 50 78C52 73 52 70 51 68C32 72 14 64 6 50Z', { depth: .24, scale: 1.12, line: .3, accent: (x, y, n) => x < 82 && x > 28 && sin(x * .9 + (floor(y / 4) % 2) * 3) > .55 ? 0 : x > 84 || y < 29 || y > 69 ? 1 : -.5 }), ball(.03, [-.7, .1, .15], .05, 1), ball(.03, [-.7, .1, -.15], .05, 1), [.03, (u, v, w, t) => [-.46 + .06 * sin(t * PI), .24 - .5 * t, .2 * sin(t * PI) * (w > .5 ? 1 : -1), 0, -1]]], 0, [0, 1, 0, 0], .1],
    bird: () => [[...drawing('M50 24C53 25 55 29 55 34C66 28 82 26 99 38C86 38 78 42 70 48C64 52 58 54 55 56C55 62 56 68 62 84C56 80 52 74 50 72Z', { depth: .06, mirror: 1, scale: 1.15, line: .36, accent: (x, y, n) => y > 62 ? 1 : x > 60 && sin((x + y * .6) * 1.1) > .3 ? 0 : -.45 }), [.05, (u, v) => { const p = sph(u, v); return [p[0] * .07, p[1] * .1 + .52, p[2] * .07, 0, -1]; }], [.02, (u, v, w) => [(v - .5) * .05 * (1 - u), .62 + u * .12, 0, 1, -1]]], 0, [0, 0, .8, 0], -.75],
    heart: () => { const pt = () => { for (;;) { const p = sph(R(), R()), F = r => { const x = p[0] * r, y = p[1] * r, z = p[2] * r, a = x * x + 2.25 * z * z + y * y - 1; return a ** 3 - x * x * y ** 3 - .1125 * z * z * y ** 3; }; let a = .2, b = 1.6; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; F(m) > 0 ? b = m : a = m; } return [p[0] * a * .82, p[1] * a * .82 - .08, p[2] * a * .82]; } };
      return [[[.82, u => { const p = pt(); return [...p, p[0] + p[1] * .5 < -.15 ? 0 : -.2, (p[1] + 1) / 2]; }], [.18, () => { const p = pt(), k = .5 + R() * .25; return [p[0] * k, p[1] * k, p[2] * k, 1, -1]; }]], 0, [1, 0, 0, 0], .05]; },
    cell: () => { const o = [[.3, (u, v) => { const p = sph(u, v), k = .98 + .05 * sin(p[0] * 7) * cos(p[1] * 6); return [p[0] * k, p[1] * k * .88, p[2] * k, -.45, -1]; }], ball(.17, [-.2, .1, 0], .32, 0), ball(.05, [-.16, .14, .05], .12, 1)];
      for (let i = 0; i < 9; i++) { const d = fib(i, 9), c = [d[0] * .64, d[1] * .55, d[2] * .64], a = i * 1.3; o.push([.03, (u, v, w) => { const p = sph(u, v); let x = p[0] * .16, y = p[1] * .07; if (w > .6) { x = (u - .5) * .28; y = .05 * sin(x * 60) * (1 - abs(x) * 5); } const q = rot(x, y, a); return [c[0] + q[0], c[1] + q[1], c[2] + p[2] * .07, w > .6 ? 0 : 1, -1]; }]); }
      for (let i = 0; i < 4; i++) o.push([.045, (u, v, w, t) => { const a = -1.1 + 2.2 * t, r = .42 + i * .06 + .02 * sin(t * 22); return [-.2 + r * cos(a), .1 + r * sin(a), (w - .5) * .4, -.05, t]; }]); return [o, 1, , .2]; },
    fern: n => { fern = fernPts(n); let i = 0; return [[[1, u => { const p = fern[i++ % fern.length], h = p[1] / 10; return [p[0] / 5 + .0, h * 2 - 1, .45 * sin(h * 2.2) * h - .2 + p[0] * .04 * p[0] * .4, u > .93 ? 1 : 0, h]; }]], 0, , .05]; },
    flower: () => [[[.42, (u, v, w, t) => { const i = floor(t * 420), r = .52 * sqrt(i / 420), a = i * G, q = .013; return [r * cos(a) + (u - .5) * q * 2, r * sin(a) + (v - .5) * q * 2, .16 * (1 - r * r * 3) + w * .02, 1, r]; }],
      ...[0, 1].flatMap(l => Array.from({ length: 21 }, (_, i) => { const a = (i + l * .5) * TAU / 21; return [.5 / 21, (u, v, w) => { const e = w < .6 ? (v < .5 ? 0 : 1) : v, x = .46 + u * (.56 - l * .06), y = (e - .5) * .2 * pow(sin(PI * pow(u, .8)), .8); const q = rot(x, y, a); return [q[0], q[1], .02 + .16 * u * (1 - u) * 2 - l * .06 - u * u * .1, w < .6 ? .001 : -.3, -1]; }]; }))], 0, , -.35],
    soil: () => { const o = [[.13, (u, v, w, t) => [.05 * sin(t * 3), t * .72, 0, 0, t]], [.13, (u, v) => { const r = sqrt(u) * 1.1, a = v * TAU; return [r * cos(a), .02 * sin(r * 20 + a * 3), r * sin(a) * .7, -.45, -1]; }]];
      [1, -1].forEach(s => o.push([.15, (u, v, w) => { const x = u * .74, e = w < .4 ? (v < .5 ? -1 : 1) : w < .55 ? 0 : v * 2 - 1, k = .17 * sin(PI * pow(u, .75)) * e; return [s * x + .01, .7 + .34 * sin(u * 2) - .08 * u + k * .55, k, w < .55 ? 0 : 1, w < .55 ? u : -1]; }]));
      const root = (x, y, z, a, b, l, d) => { const X = x + sin(a) * l, Y = y - cos(a) * l * .9, Z = z + b * l; o.push([.05 * l * 2.4, (u, v, w, t) => [lerp(x, X, t) + .015 * sin(t * 9), lerp(y, Y, t), lerp(z, Z, t), d ? -.05 : 0, 1 - t]]); if (d < 4) [-1, 1].forEach(s => root(X, Y, Z, a * .6 + s * (.4 + R() * .3), b + (R() - .5) * .9, l * .68, d + 1)); }; root(0, 0, 0, 0, 0, .3, 0); return [o, 1, , .12]; },
    wheat: () => { const o = [[.12, (u, v, w, t) => [-.28 + .28 * t + .1 * t * t, -1.05 + 1.1 * t, 0, 0, t]]]; for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, h = i / 20, x = .1 + .16 * h, y = 0 + .8 * h, k = 1 - .45 * h * h; o.push([.033, (u, v) => { const p = sph(u, v), q = rot(p[0] * .05 * k, p[1] * .125 * k, -s * .5 - .15); return [x + s * .085 * k + q[0], y + q[1], p[2] * .05 + (i % 4 < 2 ? .05 : -.05), 1, -1]; }], line(.009, [x + s * .12 * k, y + .08, 0], [x + s * .34, y + .62 - h * .12, (i % 3 - 1) * .14], .004, 0, 1)); }
      o.push([.09, (u, v) => { const e = (v - .5) * .13 * sin(PI * u); return [-.2 - u * .5, -.6 + .75 * u - .75 * u * u + e, e, -.1, u]; }]); return [o, 0, , 0]; },
    vitamins: () => [[[.16, (u, v, w, t) => { const a = t * TAU; return [cos(a) * (.94 + u * .05), sin(a) * (.94 + u * .05), (v - .5) * .24, 1, t]; }], [.07, (u, v) => { const a = v * TAU, r = .86 + u * .06; return [r * cos(a), r * sin(a), (R() - .5) * .2, -.4, -1]; }],
      [.77, (u, v, w) => { const k = floor(v * 10), f = v * 10 - k, e = w < .42, r = e && f < .5 ? .1 + .72 * u : e ? .8 : .12 + .68 * sqrt(u), g = .05 / r, h = PI / 10 - g; let a; if (e && f < .5) a = (f < .25 ? -1 : 1) * h; else a = (e ? (f - .75) * 4 : (R() * 2 - 1)) * h; const A = k * TAU / 10 + a; return [r * cos(A), r * sin(A), (R() - .5) * .16, e ? 0 : R() < .3 ? 1 : -.4, -1]; }]], 0, , -.3],
    virus: () => [[ball(.4, [0, 0, 0], .58, -.1), ...Array.from({ length: 46 }, (_, i) => { const d = fib(i, 46); return [.6 / 46, (u, v, w) => { if (w < .3) { const r = .58 + u * .24; return [d[0] * r, d[1] * r, d[2] * r, 0, -1]; } const p = sph(u, v), r = .87; return [d[0] * r + p[0] * .062, d[1] * r + p[1] * .062, d[2] * r + p[2] * .062, 1, -1]; }]; })], 1, , .2, .6],
    vaccine: () => { const o = [], tube = (w, a, b, r, t, solid) => o.push([w, (u, v, q) => { const A = v * TAU, k = solid ? r * sqrt(q) : r; return [lerp(a, b, u), k * cos(A), k * sin(A), t, solid ? u : -1]; }]);
      tube(.26, -.42, .42, .19, -.1); tube(.24, .02, .42, .165, 1, 1); tube(.05, 0, .02, .17, 0, 1); tube(.09, -.92, 0, .045, 0); tube(.07, -.44, -.42, .32, 0, 1); tube(.07, -.95, -.92, .22, 0, 1); tube(.05, .42, .54, .07, 0); tube(.05, .54, 1.02, .01, 0); o.push(ball(.03, [1.08, 0, 0], .035, 1));
      for (let i = 0; i < 7; i++) o.push([.013, (u, v, w, t) => { const a = t * 2 + .4; return [-.3 + i * .1, .195 * sin(a), .195 * cos(a), 0, -1]; }]); return [o.map(([w, f]) => [w, (...a) => { const p = f(...a), q = rot(p[0], p[1], -.62); return [q[0], q[1], p[2], p[3], p[4]]; }]), 0, , .1]; },
    earth: () => { const pt = l => { for (;;) { const p = sph(R(), R()), lat = Math.asin(p[1]) * 180 / PI, lon = Math.atan2(p[0], p[2]) * 180 / PI + 78; if (!!isLand((lon + 540) % 360 - 180, lat) === l) return p; } };
      return [[[.66, u => [...pt(true), 0, -1]], [.2, () => [...pt(false), -.85, -1]], [.1, (u, v, w, t) => { const a = t * TAU, [y, z] = rot(1.2 * sin(a), 0, 1.12); return [1.2 * cos(a), y, z, 1, t]; }]], 1, , .3, 1]; },
    dust: () => [[[1, () => { const p = sph(R(), R()), q = .5 + R() * 1.6; return [p[0] * q * 1.4, p[1] * q, p[2] * q * .6, -.3, -1]; }]], 0],
    dna: () => [[...[0, PI].map((o, i) => [.34, (u, v, w, t) => { const a = t * TAU * 1.6 + o; return [.36 * cos(a) + (u - .5) * .05, t * 2.3 - 1.15, .36 * sin(a) + (v - .5) * .05, i, t]; }]), [.32, (u, v, w) => { const k = floor(v * 22 + .5) / 22, a = k * TAU * 1.6, r = (u * 2 - 1) * .36; return [r * cos(a), k * 2.3 - 1.15, r * sin(a), r > 0 ? 0 : 1, -1]; }]], 1, , .1]
  };
  // topic number -> shape
  const TOPICS = [, 'motion', 'sound', 'light', 'heat', 'electricity', 'radiation', 'atom', 'table', 'metals', 'acids', 'carbon', 'butterfly', 'fish', 'bird', 'heart', 'cell', 'fern', 'flower', 'soil', 'wheat', 'vitamins', 'virus', 'vaccine', 'earth'];

  const cache = {};
  function make(name, n) {
    const key = name + n; if (cache[key]) return cache[key];
    const [parts, spin, mode, tilt, solid] = name[0] === '=' ? [word(name.slice(1)), 0, undefined, 0] : (SHAPES[name] || SHAPES.atom)(n);
    const d = new Float32Array(n * 5), main = floor(n * .94), W = parts.reduce((s, p) => s + p[0], 0), order = new Uint32Array(n).map((_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = floor(R() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    let i = 0, acc = 0;
    for (const [w, f] of parts) { const from = floor(main * acc / W); acc += w; const to = floor(main * acc / W + 1e-6); for (i = from; i < to; i++) d.set(f(R(), R(), R(), (i - from) / (to - from)), order[i] * 5); }
    for (i = main; i < n; i++) { const p = sph(R(), R()), r = 1.2 + R() * 1.3; d.set([p[0] * r * 1.3, p[1] * r, p[2] * r * .6, -.45, -1], order[i] * 5); } // loose dust around the object
    return cache[key] = { d, spin, mode: mode || [0, 0, 0, 0], tilt: tilt || 0, solid: solid || 0 };
  }

  const VS = `precision highp float;attribute vec3 a,b;attribute vec2 ta,tb;attribute vec4 r;
uniform float k,T,asp,px,S,burst,push,yaw,solid;uniform vec2 off,ptr,tilt;uniform vec4 ma,mb;varying float vA,vT;
vec3 mv(vec3 p,vec4 m){float bt=pow(max(0.,sin(T*4.)),8.)+.55*pow(max(0.,sin(T*4.-.95)),8.);p*=1.+m.x*.09*bt;
p.z+=m.y*sin(p.x*2.6-T*3.2)*.13*(p.x+1.1);
if(m.z>0.){float g=m.z*(.25+.75*sin(T*3.1)),x=p.x;p.x=x*cos(g);p.z+=abs(x)*sin(g);}
p.y+=m.w*.15*sin(length(p.xz)*11.-T*3.4)*(1.1-.5*length(p.xz));return p;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){float e=clamp(k*1.7-r.x*.7,0.,1.);e=e*e*(3.-2.*e);vec3 p=mix(mv(a,ma),mv(b,mb),e);float f=sin(e*3.14159);
p+=(r.yzw-.5)*f*1.3;p.xz=ro(f*1.4)*p.xz;p+=.011*sin(T*(.5+r.yzw)+r.zwy*40.);
p*=1.+burst*(.2+r.y*r.y*2.2);
p.xz=ro(yaw)*p.xz;p.yz=ro(tilt.x)*p.yz;p.xz=ro(tilt.y)*p.xz;
float w=3.6/(3.6-p.z);vec2 q=p.xy*w*S;q.x/=asp;q+=off;
vec2 d=(q-ptr)*vec2(asp,1.);float h=exp(-dot(d,d)*22.)*push;q+=normalize(d+1e-4)*vec2(1./asp,1.)*h*.16;
gl_Position=vec4(q,0.,1.);
vec2 t=mix(ta,tb,step(.5,e));float g=t.y<0.?0.:smoothstep(.84,1.,fract(t.y-T*.22+1.));
vT=clamp(max(t.x,g*.9),0.,1.);
float big=step(.985,r.w);
gl_PointSize=px*S*(1.5+1.5*r.z+3.5*big+2.4*g)*w*w;
vA=clamp((.62+.3*r.y+min(t.x,0.)*.62+g*.5)*mix(smoothstep(-1.5,.9,p.z)*1.45,smoothstep(-.05,.45,p.z)*1.35+.06,solid),0.03,1.)*(1.-big*.45);}`;
  const FS = `precision mediump float;varying float vA,vT;uniform vec3 ink,acc;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.3,d)*vA;gl_FragColor=vec4(mix(ink,acc,vT)*a,a);}`;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  window.Matter = function (cv, o) {
    const gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: !!o.keep });
    if (!gl) return null;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || o.still;
    const small = innerWidth < 760, n = o.n || (small ? 9000 : 17000);
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    const U = new Proxy({}, { get: (c, k) => k in c ? c[k] : c[k] = gl.getUniformLocation(pr, k) });
    const A = gl.createBuffer(), B = gl.createBuffer(), C = gl.createBuffer(), rnd = new Float32Array(n * 4).map(R);
    const bind = (buf, data, list, stride) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); list.forEach(([nm, sz, of]) => { const l = gl.getAttribLocation(pr, nm); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, stride, of); }); };
    bind(C, rnd, [['r', 4, 0]], 16);
    let from = make(o.shape || 'atom', n), to = from, name = o.shape, next = null, k = 1, T = o.time || 0, last = 0, raf = 0, on = true, seen = true, acc = 0, drag = 0, burst = 0, push = 0;
    const view = { x: o.x || 0, y: o.y || 0, s: o.s || .7 }, goal = { ...view }, ptr = { x: 9, y: 9, X: 9, Y: 9 };
    const load = () => { bind(A, from.d, [['a', 3, 0], ['ta', 2, 12]], 20); bind(B, to.d, [['b', 3, 0], ['tb', 2, 12]], 20); }; load();
    gl.uniform3fv(U.ink, hex(o.ink || '#ffffff')); gl.uniform3fv(U.acc, hex(o.accent || '#ffd21f'));
    const size = () => { const d = min(devicePixelRatio || 1, small ? 1.75 : 2), w = cv.clientWidth * d | 0, h = cv.clientHeight * d | 0; if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } };
    function frame(ms) {
      raf = 0; const dt = min(.05, (ms - last) / 1000 || .016); last = ms; if (!calm) T += dt;
      size(); const asp = cv.width / cv.height || 1, ez = 1 - Math.exp(-dt * 5);
      if (k < 1) k = calm ? 1 : min(1, k + dt / 1.5);
      if (k >= 1 && from !== to) { from = to; load(); }
      if (k >= 1 && next) { const q = next; next = null; go(q); }
      for (const i in view) view[i] = calm ? goal[i] : lerp(view[i], goal[i], ez);
      ptr.x = lerp(ptr.x, ptr.X, ez * 1.6); ptr.y = lerp(ptr.y, ptr.Y, ez * 1.6); burst *= Math.exp(-dt * 2.6); push = lerp(push, ptr.X < 5 ? 1 : 0, ez);
      const sp = lerp(from.spin, to.spin, k); if (sp > .5) acc += dt * .3 * (calm ? 0 : 1); else acc = lerp(acc, Math.round(acc / TAU) * TAU, ez * .5);
      gl.uniform1f(U.k, k); gl.uniform1f(U.solid, lerp(from.solid, to.solid, k)); gl.uniform1f(U.T, T); gl.uniform1f(U.asp, asp); gl.uniform1f(U.px, cv.height / 520 * (o.dot || 1)); gl.uniform1f(U.S, view.s); gl.uniform1f(U.burst, burst); gl.uniform1f(U.push, calm ? 0 : push);
      gl.uniform1f(U.yaw, acc + drag + (1 - sp) * .42 * sin(T * .55)); gl.uniform2f(U.off, view.x, view.y); gl.uniform2f(U.ptr, ptr.x, ptr.y);
      gl.uniform2f(U.tilt, lerp(from.tilt, to.tilt, k) - (ptr.X < 5 && !calm ? ptr.y * .12 : 0), ptr.X < 5 && !calm ? ptr.x * .15 : 0);
      gl.uniform4fv(U.ma, from.mode); gl.uniform4fv(U.mb, to.mode);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, n);
      if (on && seen && !document.hidden && (!calm || k < 1)) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && on && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    function go(s) { if (k < 1) { next = s; return; } if (s === name) return; name = s; to = make(s, n); bind(B, to.d, [['b', 3, 0], ['tb', 2, 12]], 20); k = 0; kick(); }
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; kick(); }).observe(cv);
    document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); on = false; cv.hidden = true; });
    if (matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2, inside = abs(x) <= 1 && abs(y) <= 1; if (inside && ptr.X > 5) { ptr.x = x; ptr.y = y; } ptr.X = inside ? x : 9; ptr.Y = inside ? y : 9; if (!inside) ptr.x = ptr.y = 9; if (e.buttons && inside && !e.target.closest('a,button,input,label')) drag += e.movementX * .008; }, { passive: true });
    }
    kick();
    return { to: go, place(x, y, s) { goal.x = x; goal.y = y; goal.s = s; kick(); }, burst(v = 1) { if (!calm) burst = v; kick(); }, active(v) { on = v; kick(); }, get shape() { return name; } };
  };
  window.Matter.topics = TOPICS;
})();
