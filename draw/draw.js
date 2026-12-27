// 그림그리기. 그림은 픽셀이 아니라 '선 목록'으로 기억한다 → 되돌리기·다시 열기·춤추기가 모두 이 목록 하나로 된다.
//  선 = { kind: ''|'rainbow'|'star'|'stamp'|'fill', color, w(굵기), pts:[x,y,…], img(도장) }.  좌표는 처음 그린 종이 크기(doc.w×doc.h) 기준
(function () {
  'use strict';
  const COLORS = ['#E9473F', '#FF9A3C', '#FFD23F', '#5DBB63', '#8F9A4E', '#54BDE8', '#9DC1E6', '#3B6FD4', '#4A78A6', '#9B62D0', '#F77FB0', '#F4B98E', '#8A5A3A', '#3D3A3A', '#A9B4BE', '#FFFFFF']   // 올리브(티라노)·연하늘(코코 티셔츠)·청바지색 포함;
  const SIZES = [8, 16, 32], STAMP_H = { 8: 100, 16: 165, 32: 250 }, V = '../voyage/img/', P = '../shared/pics/';
  // 도장: [그림, 부를 이름, 크기 배율]
  const STAMPS = [[V + 'tino_cheer', '티노', 1], [V + 'coco_cheer', '코코', 1], [V + 'trex', '티라노사우루스', 1.1], [V + 'trike', '트리케라톱스', 1], [V + 'spino', '스피노사우루스', .95], [P + '브라키오사우루스', '브라키오사우루스', 1.15], [P + '스테고사우루스', '스테고사우루스', .9], [V + 'ptera', '프테라노돈', .9],
    [V + 'orca', '범고래', .95], [V + 'humpback', '혹등고래', .95], [V + 'narwhal', '일각고래', .9], [V + 'sperm', '향유고래', .7], [V + 'jelly', '해파리', .9], [P + '물고기', '물고기', .5], [P + '기차', '기차', .8], [P + '나비', '나비', .55], [P + '나무', '나무', 1.1], [P + '해', '해', .8], [P + 'o_cloud', '', .6], [P + 'o_heart', '', .5]];
  const PAPERS = ['', 'bg_pk_beach', 'bg_sea', 'bg_pk_forest', 'bg_stars', 'bg_sky'];
  // 밑그림 종이('line:이름'): 색칠 놀이 밑그림을 종이 가운데 깔고, 그린 색은 늘 선 아래로 들어간다
  const LINES = ['dance', 'sit', 'fingerheart', 'run', 'trex', 'trike', 'dolphin', 'narwhal', 'clap', 'thumbsup', 'proud', 'present', 'spino', 'beluga', 'jelly', 'ptera'], G = '../coloring/pages/', lineOf = d => d.bg && d.bg.startsWith('line:') ? d.bg.slice(5) : '';
  function sheet(c, d) { const n = lineOf(d); if (!n) return; const im = img(G + n, '.png'); if (im) { const q = Math.min(d.w, d.h) * .98; c.drawImage(im, (d.w - q) / 2, (d.h - q) / 2, q, q); } }
  const $ = s => document.querySelector(s), canvas = $('#board'), ctx = canvas.getContext('2d'), tray = $('#tray'), TAU = Math.PI * 2;
  const state = { tool: 'pen', color: COLORS[0], size: SIZES[1], stamp: 0, tray: 'color' };
  const fresh = bg => ({ id: Date.now(), t: Date.now(), w: 0, h: 0, bg: bg || '', strokes: [] });
  let doc = fresh(), undo = [], dpr = 1, view = { k: 1, x: 0, y: 0 }, live = null, pops = [];
  let lastFill = 0; const cur = new Map();   // 손가락마다 하나씩

  // ───── 그림 파일
  const imgs = {}, img = (src, ext) => { let im = imgs[src]; if (!im) { im = imgs[src] = new Image(); im.onload = () => { if (!live) paintAll(); }; im.src = src.startsWith('data:') ? src : src + (ext || '.webp'); } return im.complete && im.naturalWidth ? im : null; };

  // ───── 소리: 그을 때 또로롱 (사이트 음소거를 따른다)
  const muted = () => !!(window.TK && TK.muted); let ac = null, lastTone = 0, step = 0;
  const audio = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
  const NOTE = [0, 2, 4, 7, 9, 12, 14, 16];
  function tone(n, vol, type) { if (muted() || !audio()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = 392 * Math.pow(2, NOTE[((n % 8) + 8) % 8] / 12); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .1, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .4); }
  const trail = () => { const t = performance.now(); if (t - lastTone > 170) { lastTone = t; tone(step++ % 14 < 7 ? step % 7 : 7 - step % 7, state.tool === 'eraser' ? .03 : .06, 'triangle'); } };
  const call = name => { if (name && window.H && H.speak) H.speak(name); };

  // ───── 선 그리기
  const STARS = ['#F2C94C', '#FF8FA8', '#7CC6F2', '#8FD694', '#C79BF2'];
  function starAt(c, x, y, r, n) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + n * .7, q = i % 2 ? r * .5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = STARS[n % 5]; c.strokeStyle = '#5A4636'; c.lineWidth = Math.max(1.2, r * .12); c.lineJoin = 'round'; c.fill(); c.stroke(); }
  // from: 이 점부터 이어 그림. 무지개·별은 지나온 길이(s.len)·별 개수(s.n)를 기억해 언제 다시 그려도 똑같다
  function drawStroke(c, s, from) {
    const p = s.pts; c.lineCap = c.lineJoin = 'round';
    if (s.kind === 'fill') { const im = s.cv || img(s.img); if (im) c.drawImage(im, s.rect[0], s.rect[1], s.rect[2], s.rect[3]); return; }
    if (s.kind === 'stamp') { const im = img(s.img), h = s.w; if (im) { const w = h * im.naturalWidth / im.naturalHeight; c.save(); c.translate(p[0], p[1]); if (s.flip) c.scale(-1, 1); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); } return; }
    if (!s.kind) {
      c.strokeStyle = c.fillStyle = s.color; c.lineWidth = s.w; c.beginPath();
      if (p.length === 2) { c.arc(p[0], p[1], s.w / 2, 0, TAU); c.fill(); return; }
      const i0 = Math.max(2, from || 2); c.moveTo(p[i0 - 2], p[i0 - 1]); for (let i = i0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); return;
    }
    const r = s.w * .8 + 6, gap = r * 2.1;
    if (!from) { s.len = 0; s.n = 0; if (s.kind === 'star') starAt(c, p[0], p[1], r, s.n++); else { c.fillStyle = 'hsl(0,90%,62%)'; c.beginPath(); c.arc(p[0], p[1], s.w / 2, 0, TAU); c.fill(); } from = 2; }
    for (let i = from; i < p.length; i += 2) {
      const x = p[i - 2], y = p[i - 1], dx = p[i] - x, dy = p[i + 1] - y, d = Math.hypot(dx, dy); if (!d) continue;
      if (s.kind === 'star') while (s.n * gap <= s.len + d) { const t = (s.n * gap - s.len) / d; starAt(c, x + dx * t, y + dy * t, r, s.n++); }
      else { const k = Math.max(1, Math.ceil(d / 6)); c.lineWidth = s.w; for (let q = 0; q < k; q++) { c.strokeStyle = 'hsl(' + ((s.len + d * q / k) * .8 % 360) + ',90%,62%)'; c.beginPath(); c.moveTo(x + dx * q / k, y + dy * q / k); c.lineTo(x + dx * (q + 1) / k, y + dy * (q + 1) / k); c.stroke(); } }
      s.len += d;
    }
  }
  const pad = s => s.kind === 'stamp' ? s.w * .62 : s.kind === 'star' ? s.w * .8 + 8 : s.w / 2 + 1;
  function box(s) { if (s.rect) return { x0: s.rect[0], y0: s.rect[1], x1: s.rect[0] + s.rect[2], y1: s.rect[1] + s.rect[3] }; const r = pad(s), p = s.pts; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return { x0: a - r, y0: b - r, x1: c + r, y1: d + r }; }

  // ───── 화면: 종이 크기를 기억해 두고, 화면을 돌리거나 다른 기기에서 열면 그림 전체가 보이게 맞춘다
  function paper(c, bg, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); if (!bg || bg.startsWith('line:')) return; const im = img(P + bg); if (!im) return; const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; c.globalAlpha = .8; c.drawImage(im, (w - a) / 2, (h - b) * .6, a, b); c.globalAlpha = 1; }
  const toDoc = () => ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
  function paintAll() { ctx.setTransform(1, 0, 0, 1, 0, 0); paper(ctx, doc.bg, canvas.width, canvas.height); toDoc(); for (const s of doc.strokes) drawStroke(ctx, s, 0); for (const c of cur.values()) if (c.s) drawStroke(ctx, c.s, 0); showLine(); }
  const over = $('#line'); let overSrc = '';   // 선은 그림판 위에 얹은 그림 한 장: 그리는 동안에도 늘 선이 보이고, 매번 다시 그리지 않아도 된다
  function showLine() { const n = live ? '' : lineOf(doc); over.hidden = !n; if (!n) return; if (overSrc !== n) over.src = G + (overSrc = n) + '.png'; const r = canvas.getBoundingClientRect(), q = Math.min(doc.w, doc.h) * .98 * view.k; over.style.cssText = `left:${r.left + view.x + (doc.w * view.k - q) / 2}px;top:${r.top + view.y + (doc.h * view.k - q) / 2}px;width:${q}px;height:${q}px`; }
  function fit() { const w = canvas.width / dpr, h = canvas.height / dpr; if (!doc.w) { view = { k: 1, x: 0, y: 0 }; return; } const k = Math.min(w / doc.w, h / doc.h); view = { k, x: (w - doc.w * k) / 2, y: (h - doc.h * k) / 2 }; }
  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); const r = canvas.getBoundingClientRect(), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr)); if (canvas.width === w && canvas.height === h) return; canvas.width = w; canvas.height = h; fit(); if (live) live.cache(); else paintAll(); }
  addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  const pos = e => { const r = canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left - view.x) / view.k * 10) / 10, Math.round((e.clientY - r.top - view.y) / view.k * 10) / 10]; };

  // ───── 페인트: 톡 한 곳을 둘러싼 선 안쪽을 칠한다. 결과는 색 조각 그림으로 기억한다(나중에 옆 선을 지워도 그대로)
  //  아이가 그린 동그라미는 끝이 잘 안 만난다 → 선을 잠깐 굵게 보고 채운 뒤(틈 약 16px 까지 막힘) 다시 선까지 넓힌다. 그 자리가 너무 좁으면 덜 굵게 다시
  function flood(px, py, color) {
    const q = Math.min(1, 1000 / doc.w), W = Math.ceil(doc.w * q), H = Math.ceil(doc.h * q), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.setTransform(q, 0, 0, q, 0, 0); for (const s of doc.strokes) drawStroke(x, s, 0); sheet(x, doc);
    const d = x.getImageData(0, 0, W, H).data, N = W * H, sx = Math.max(0, Math.min(W - 1, Math.round(px * q))), sy = Math.max(0, Math.min(H - 1, Math.round(py * q))); let at = sy * W + sx;
    const read = i => { const a = d[i * 4 + 3] / 255; return [d[i * 4] * a, d[i * 4 + 1] * a, d[i * 4 + 2] * a, d[i * 4 + 3]]; }, wallFrom = t => { const w = new Uint8Array(N); for (let i = 0, j = 0; i < N; i++, j += 4) { const a = d[j + 3] / 255; if (Math.abs(d[j] * a - t[0]) + Math.abs(d[j + 1] * a - t[1]) + Math.abs(d[j + 2] * a - t[2]) + Math.abs(d[j + 3] - t[3]) > 70) w[i] = 1; } return w; };
    if (lineOf(doc)) { const dark = i => d[i * 4 + 3] > 120 && d[i * 4] < 70 && d[i * 4 + 1] < 60 && d[i * 4 + 2] < 60; if (dark(at)) out: for (let r = 1; r < 14; r++) for (let k = 0; k < 16; k++) { const X = Math.round(sx + Math.cos(k * TAU / 16) * r), Y = Math.round(sy + Math.sin(k * TAU / 16) * r), i = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !dark(i)) { at = i; break out; } } }   // 선을 짚었으면 바로 옆 칸
    const wall = wallFrom(read(at)), far = new Uint8Array(N).fill(255);   // far: 선까지 거리(상하좌우 걸음)
    for (let i = 0; i < N; i++) { if (wall[i]) far[i] = 0; else { const X = i % W; if (X) far[i] = Math.min(far[i], far[i - 1] + 1); if (i >= W) far[i] = Math.min(far[i], far[i - W] + 1); } }
    for (let i = N - 1; i >= 0; i--) { const X = i % W; if (X < W - 1 && far[i + 1] + 1 < far[i]) far[i] = far[i + 1] + 1; if (i < N - W && far[i + W] + 1 < far[i]) far[i] = far[i + W] + 1; }
    const g = (lineOf(doc) ? [2, 0] : [10, 5, 2, 0]).map(v => Math.round(v * q)).find(v => far[at] > v); if (g === undefined) return null;
    const on = new Uint8Array(N); let list = [at], all = []; on[at] = 1;
    const spread = ok => { const next = []; for (const i of list) { const X = i % W; if (X && !on[i - 1] && ok(i - 1)) { on[i - 1] = 1; next.push(i - 1); } if (X < W - 1 && !on[i + 1] && ok(i + 1)) { on[i + 1] = 1; next.push(i + 1); } if (i >= W && !on[i - W] && ok(i - W)) { on[i - W] = 1; next.push(i - W); } if (i < N - W && !on[i + W] && ok(i + W)) { on[i + W] = 1; next.push(i + W); } } for (const i of next) all.push(i); list = next; };
    all.push(at); while (list.length) spread(i => far[i] > g);
    list = all.slice(); for (let k = 0; k < g * 2 + 1 && list.length; k++) spread(i => !wall[i]);   // 선까지 다시 넓히기
    list = all.slice(); spread(() => true); spread(() => true);   // 선 밑으로 조금 더: 흰 틈이 안 보이게
    let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const i of all) { const X = i % W, Y = (i - X) / W; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    const m = document.createElement('canvas'); m.width = x1 - x0 + 1; m.height = y1 - y0 + 1; const mx = m.getContext('2d'), o = mx.createImageData(m.width, m.height), col = [1, 3, 5].map(k => parseInt(color.slice(k, k + 2), 16));
    for (const i of all) { const X = i % W, j = ((i - X) / W - y0) * m.width + X - x0; o.data.set([col[0], col[1], col[2], 255], j * 4); } mx.putImageData(o, 0, 0);
    return { kind: 'fill', color, w: 0, pts: [px, py], img: m.toDataURL('image/png'), cv: m, rect: [x0 / q, y0 / q, m.width / q, m.height / q] };
  }
  const fillAt = (s, x, y) => { const m = s.cv || img(s.img); if (!m) return false; const c = document.createElement('canvas'); c.width = c.height = 1; const k = c.getContext('2d'), w = m.naturalWidth || m.width, h = m.naturalHeight || m.height; k.drawImage(m, -(x - s.rect[0]) / s.rect[2] * w, -(y - s.rect[1]) / s.rect[3] * h); return k.getImageData(0, 0, 1, 1).data[3] > 100; };

  // ───── 지우개: 지나간 길에 닿은 선을 통째로 뺀다
  function near(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(ax + t * dx - px, ay + t * dy - py); }
  function hits(s, x, y, r) { if (s.kind === 'fill') return false; const b = s.box || (s.box = box(s)); if (x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) return false; const p = s.pts, reach = r + (s.kind === 'stamp' ? s.w * .38 : s.kind === 'star' ? s.w * .8 + 6 : s.w / 2); if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y) <= reach; for (let i = 2; i < p.length; i += 2) if (near(x, y, p[i - 2], p[i - 1], p[i], p[i + 1]) <= reach) return true; return false; }
  function erase(c, x, y) { const r = Math.max(10, state.size), n = Math.max(1, Math.ceil(Math.hypot(x - c.x, y - c.y) / r)); let hit = false; for (let q = 1; q <= n; q++) { const ex = c.x + (x - c.x) * q / n, ey = c.y + (y - c.y) * q / n; for (let i = doc.strokes.length - 1; i >= 0; i--) if (hits(doc.strokes[i], ex, ey, r)) { c.del.push({ s: doc.strokes[i], i }); doc.strokes.splice(i, 1); hit = true; } } c.x = x; c.y = y; if (hit) { paintAll(); trail(); } }

  // ───── 손가락: 닿는 손가락마다 따로 그린다 (손바닥이 먼저 닿아도 그리는 손가락이 막히지 않게)
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); audio(); resize(); try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
    if (live) { live.poke(...pos(e)); return; }
    if (state.tray === 'paper') setTray(); if (!doc.w) { doc.w = canvas.width / dpr; doc.h = canvas.height / dpr; }
    const [x, y] = pos(e);
    if (state.tool === 'eraser') { const c = { x, y, del: [] }; cur.set(e.pointerId, c); erase(c, x, y);
      if (!c.del.length) for (let i = doc.strokes.length - 1; i >= 0; i--) if (doc.strokes[i].kind === 'fill' && fillAt(doc.strokes[i], x, y)) { c.del.push({ s: doc.strokes[i], i }); doc.strokes.splice(i, 1); paintAll(); tone(1, .1); break; }   // 칠한 자리는 콕 찍었을 때만 지운다(문지르다 배경까지 날아가지 않게)
      return; }
    if (state.tool === 'fill') { const t = performance.now(); if (t - lastFill < 300) return; const s = flood(x, y, state.color); if (!s) return; lastFill = t; s.box = box(s); doc.strokes.push(s); push({ add: s }); paintAll(); tone(6, .16); setTimeout(() => tone(3, .1), 70); save(); return; }
    if (state.tool === 'stamp') {
      if ([...cur.values()].some(c => c.s && c.s.kind === 'stamp' && Math.hypot(c.s.pts[0] - x, c.s.pts[1] - y) < c.s.w)) return;   // 손바닥이 겹쳐 찍는 것 막기
      const S = STAMPS[state.stamp], s = { kind: 'stamp', img: S[0], w: Math.round(STAMP_H[state.size] * S[2]), pts: [x, y], flip: x > doc.w / 2 ? 1 : 0 }; cur.set(e.pointerId, { s, t: performance.now() }); pop(); tone(5, .16); call(S[1]); return;
    }
    const s = { kind: state.tool === 'pen' ? '' : state.tool, color: state.color, w: state.size, pts: [x, y] }; cur.set(e.pointerId, { s }); toDoc(); drawStroke(ctx, s, 0); trail();
  });
  canvas.addEventListener('pointermove', e => {
    const c = cur.get(e.pointerId); if (!c) return; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : [], evs = L.length ? L : [e];
    if (c.del) { for (const v of evs) erase(c, ...pos(v)); return; }
    const p = c.s.pts; if (c.s.kind === 'stamp') { [p[0], p[1]] = pos(e); if (!popping) pop(); return; }
    const from = p.length; for (const v of evs) { const [x, y] = pos(v); if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) > 1.2) p.push(x, y); } if (p.length > from) { toDoc(); drawStroke(ctx, c.s, from); trail(); }
  });
  const up = e => { const c = cur.get(e.pointerId); if (!c) return; cur.delete(e.pointerId); if (c.del) { if (c.del.length) push({ del: c.del }); } else { c.s.box = box(c.s); doc.strokes.push(c.s); push({ add: c.s }); if (c.s.kind === 'stamp') pops.push({ s: c.s, t: c.t }); } save(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // 도장이 찍힐 때 통통 (잠깐만 다시 그린다)
  let popping = false; function pop() { if (popping) return; popping = true; const run = () => { const now = performance.now(); pops = pops.filter(p => now - p.t < 450); if (live) { popping = false; return; } const act = pops.concat([...cur.values()].filter(c => c.s && c.s.kind === 'stamp')); const keep = act.map(p => p.s.w); act.forEach(p => { const q = Math.min(1, (now - p.t) / 450); p.s.w *= 1 + Math.sin(q * Math.PI * 3) * (1 - q) * .35; }); paintAll(); act.forEach((p, i) => { p.s.w = keep[i]; }); if (act.length) requestAnimationFrame(run); else popping = false; }; requestAnimationFrame(run); }

  // ───── 되돌리기 (새 종이도 되돌려진다)
  const undoBtn = $('#undo'); function push(a) { undo.push(a); if (undo.length > 100) undo.shift(); sync(); }
  const sync = () => { undoBtn.disabled = !undo.length; $('#live').classList.toggle('ready', doc.strokes.length > 2 && !live); };
  undoBtn.onclick = () => { const a = undo.pop(); if (!a) return; if (a.add) { const i = doc.strokes.lastIndexOf(a.add); if (i >= 0) doc.strokes.splice(i, 1); } else if (a.del) for (let k = a.del.length - 1; k >= 0; k--) doc.strokes.splice(a.del[k].i, 0, a.del[k].s); else if (a.doc) { doc = a.doc; fit(); } tone(1, .1); paintAll(); sync(); save(); };

  // ───── 그림첩: 이 기기 안에만 저장 (IndexedDB)
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('tk-draw', 1); r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); let dbp = null; const db = () => dbp = dbp || open();
  const tx = (mode, fn) => db().then(d => new Promise((ok, no) => { const t = d.transaction('docs', mode), q = fn(t.objectStore('docs')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }));
  const clean = d => ({ ...d, strokes: d.strokes.map(({ kind, color, w, pts, img, flip, rect }) => ({ kind, color, w, pts, img, flip, rect })) }), MAX = 80;
  let st = 0; const write = () => { clearTimeout(st); st = 0; if (!doc.w) return Promise.resolve(); doc.t = Date.now(); return (doc.strokes.length ? tx('readwrite', s => s.put(clean(doc))) : tx('readwrite', s => s.delete(doc.id))).catch(() => {}); }, save = () => { clearTimeout(st); st = setTimeout(write, 250); };
  const flush = () => { if (st) write(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); stopLive(); } }); addEventListener('pagehide', flush);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // 태블릿 저장 공간이 모자라도 아이 그림은 지우지 말아 달라고 브라우저에 부탁
  const all = () => tx('readonly', s => s.getAll()).then(L => L.sort((a, b) => b.t - a.t)).catch(() => []);
  function picture(d, W) { const c = document.createElement('canvas'), k = W / d.w; c.width = W; c.height = Math.round(d.h * k); const x = c.getContext('2d'); paper(x, d.bg, c.width, c.height); x.setTransform(k, 0, 0, k, 0, 0); for (const s of d.strokes) drawStroke(x, s, 0); sheet(x, d); return c; }
  const ready = d => Promise.all([...new Set(d.strokes.filter(s => s.img).map(s => s.img).concat(lineOf(d) ? [G + lineOf(d)] : d.bg ? [P + d.bg] : []))].map(s => img(s, s.startsWith(G) ? '.png' : '') || new Promise(r => { imgs[s].addEventListener('load', r); imgs[s].addEventListener('error', r); })));
  const book = $('#book'), grid = book.querySelector('.grid');
  async function showBook() { stopLive(); await write(); const L = await all(); grid.textContent = ''; book.hidden = false; for (const d of L) { await ready(d); if (book.hidden) return; const cell = document.createElement('div'), b = document.createElement('button'), g = document.createElement('button'); cell.className = 'cell'; b.className = 'pic'; b.type = g.type = 'button'; b.setAttribute('aria-label', '이 그림 이어 그리기'); b.style.backgroundImage = `url(${picture(d, 420).toDataURL('image/webp', .8)})`; b.onclick = () => { doc = d; undo = []; fit(); paintAll(); sync(); save(); book.hidden = true; tone(4, .14); }; g.className = 'dl'; g.textContent = '💾'; g.setAttribute('aria-label', '사진으로 저장'); g.onclick = () => { const a = document.createElement('a'); a.download = '티노코코-그림-' + new Date(d.id).toISOString().slice(0, 10) + '.png'; a.href = picture(d, 1600).toDataURL('image/png'); a.click(); }; cell.append(b, g); grid.append(cell); } }
  $('#open').onclick = () => { tone(3, .12); showBook(); }; $('#close').onclick = () => { book.hidden = true; };
  async function newPaper(bg) { await write(); if (doc.strokes.length) push({ doc }); doc = fresh(bg); if (lineOf(doc)) { doc.w = canvas.width / dpr; doc.h = canvas.height / dpr; img(G + lineOf(doc), '.png'); } fit(); paintAll(); setTray(); sync(); tone(7, .14); all().then(L => L.slice(MAX).forEach(d => tx('readwrite', s => s.delete(d.id)))); }

  // ───── 아래 줄: 색 / 도장 / 종이
  const btn = (cls, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.onclick = fn; tray.append(b); return b; };
  function setTray(t) {
    state.tray = t || (state.tool === 'stamp' ? 'stamp' : 'color'); tray.textContent = '';
    if (state.tray === 'color') COLORS.forEach((c, i) => { const b = btn('swatch', '색깔 ' + (i + 1), () => { state.color = c; tint(); if (state.tool !== 'pen' && state.tool !== 'fill') setTool('pen'); else setTray(); tone(i % 8, .12); }); b.style.background = c; b.dataset.color = c; b.setAttribute('aria-pressed', c === state.color && (state.tool === 'pen' || state.tool === 'fill')); });
    if (state.tray === 'stamp') STAMPS.forEach((s, i) => { const b = btn('stamp', s[1] || '도장', () => { state.stamp = i; tray.querySelectorAll('.stamp').forEach((x, k) => x.setAttribute('aria-pressed', k === i)); $('[data-tool=stamp] img').src = s[0] + '.webp'; call(s[1]); }); const im = new Image(); im.src = s[0] + '.webp'; im.alt = ''; im.draggable = false; b.append(im); b.setAttribute('aria-pressed', i === state.stamp); img(s[0]); });
    if (state.tray === 'paper') PAPERS.forEach((p, i) => { const b = btn('paper', '종이 ' + (i + 1), () => newPaper(p)); if (p) b.style.backgroundImage = `url(${P + p}.webp)`; if (i === 0) LINES.forEach(n => { const q = btn('paper sheet', '밑그림 ' + n, () => newPaper('line:' + n)); q.style.backgroundImage = `url(../coloring/thumbs/${n}.webp)`; }); });
  }
  const tint = () => { $('#drop').style.fill = state.color; };
  function setTool(t) { state.tool = t; document.querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); setTray(); }
  document.querySelectorAll('.tool').forEach(b => b.onclick = () => { setTool(b.dataset.tool); tone(2, .12); });
  const dot = () => { const d = [.18, .34, .58][SIZES.indexOf(state.size)]; $('#size i').style.cssText = `width:calc(var(--u)*${d});height:calc(var(--u)*${d})`; };
  $('#size').onclick = () => { state.size = SIZES[(SIZES.indexOf(state.size) + 1) % 3]; dot(); tone(SIZES.indexOf(state.size) * 2, .14); };
  $('#new').onclick = () => { stopLive(); setTray(state.tray === 'paper' ? '' : 'paper'); tone(3, .12); };

  // ───── ✨ 살아나라: 그린 선과 도장이 노래에 맞춰 춤추고, 만지면 폴짝 뛴다. 다시 누르거나 노래가 끝나면 원래 그림 그대로
  let song = null; const bufs = {}; const load = n => bufs[n] = bufs[n] || fetch('../voyage/snd/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)));
  function sing() { if (muted() || !audio()) return; const g = ac.createGain(), me = song = { g, on: true, src: [] }; g.gain.value = .55; g.connect(ac.destination); Promise.all(['acc1', 'mel1', 'psitta'].map(load)).then(L => { if (!me.on) return; const t = ac.currentTime + .05; for (const b of L) { const s = ac.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); me.src.push(s); } }).catch(() => {}); }
  function startLive() {
    if (live || !(doc.strokes.length || lineOf(doc))) { if (!live) { tone(0, .1); } return; }
    cur.clear(); document.body.classList.add('live'); const t0 = performance.now(), L = []; let raf = 0;
    const cache = () => { L.length = 0; const plain = doc.strokes.filter(s => s.kind !== 'stamp').length, per = lineOf(doc) ? 1e9 : Math.max(1, Math.ceil(plain / 18)); let g = null; if (lineOf(doc)) { const q = Math.min(doc.w, doc.h) * .98; L.push(g = { list: [], sheet: true, b: { x0: (doc.w - q) / 2, y0: (doc.h - q) / 2, x1: (doc.w + q) / 2, y1: (doc.h + q) / 2 }, v: 0, y: 0 }); } const mate = new Map(), still = new Set(); if (!lineOf(doc)) for (const f of doc.strokes) if (f.kind === 'fill') { if (f.rect[2] * f.rect[3] > doc.w * doc.h * .5) { still.add(f); continue; } const F = box(f), T = [f, ...doc.strokes.filter(s => { if (s === f || s.kind === 'stamp' || (s.rect && s.rect[2] * s.rect[3] > doc.w * doc.h * .5)) return false; const b = s.box || box(s); return b.x0 < F.x1 && b.x1 > F.x0 && b.y0 < F.y1 && b.y1 > F.y0; })], G0 = T.map(s => mate.get(s)).filter(Boolean), one = G0[0] || { set: new Set() }; for (const s of T.concat(...G0.map(o => [...o.set]))) { one.set.add(s); mate.set(s, one); } }
      const add = (g, s) => { const b = box(s); g.list.push(s); g.b = { x0: Math.min(g.b.x0, b.x0), y0: Math.min(g.b.y0, b.y0), x1: Math.max(g.b.x1, b.x1), y1: Math.max(g.b.y1, b.y1) }; }, group = () => { const o = { list: [], b: { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, v: 0, y: 0 }; L.push(o); return o; };
      for (const s of doc.strokes) { if (still.has(s)) { add(group(), s); L[L.length - 1].still = true; g = null; continue; } const M = mate.get(s); if (M) { if (!M.g) M.g = group(); add(M.g, s); continue; } if (s.kind === 'stamp') { L.push({ s, b: box(s), v: 0, y: 0 }); if (!lineOf(doc)) g = null; continue; } if (!g || g.list.length >= per) L.push(g = { list: [], b: { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, v: 0, y: 0 }); const b = box(s); g.list.push(s); g.b = { x0: Math.min(g.b.x0, b.x0), y0: Math.min(g.b.y0, b.y0), x1: Math.max(g.b.x1, b.x1), y1: Math.max(g.b.y1, b.y1) }; }
      const q = Math.min(1, view.k); for (const o of L) if (o.list) { const c = o.c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((o.b.x1 - o.b.x0) * q)); c.height = Math.max(1, Math.ceil((o.b.y1 - o.b.y0) * q)); const x = c.getContext('2d'); x.setTransform(q, 0, 0, q, -o.b.x0 * q, -o.b.y0 * q); o.list.forEach(s => drawStroke(x, s, 0)); if (o.sheet) sheet(x, doc); } };
    const pals = [{ n: 'tino', x: .07 }, { n: 'coco', x: .93 }];
    const frame = now => { const t = (now - t0) / 1000; if (t > 24.5) { stopLive(); return; } raf = requestAnimationFrame(frame); const W = canvas.width / dpr, H0 = canvas.height / dpr, on = Math.min(1, t * 1.5), beat = t / .75 * Math.PI;
      ctx.setTransform(1, 0, 0, 1, 0, 0); paper(ctx, doc.bg, canvas.width, canvas.height); toDoc();
      L.forEach((o, i) => { if (o.still) { ctx.drawImage(o.c, o.b.x0, o.b.y0, o.b.x1 - o.b.x0, o.b.y1 - o.b.y0); return; } o.v += 2600 / 60; o.y = Math.min(0, o.y + o.v / 60); if (o.y === 0) o.v = 0; const b = o.b, cx = (b.x0 + b.x1) / 2, cy = b.y1, big = Math.min(1, 260 / (b.x1 - b.x0 + 60)); ctx.save(); ctx.translate(cx, cy + o.y - Math.abs(Math.sin(beat + i * .9)) * 16 * on * (.5 + big * .5)); ctx.rotate(Math.sin(beat + i * 1.3) * .1 * on * big); const q = Math.sin(beat * 2 + i) * .045 * on; ctx.scale(1 + q, 1 - q); ctx.translate(-cx, -cy); if (o.s) drawStroke(ctx, o.s, 0); else ctx.drawImage(o.c, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.restore(); });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const h = Math.min(H0 * .32, W * .2); for (const p of pals) { const im = img(V + p.n + (Math.floor(t / 3) % 2 ? '_cheer' : '_dance')) || img(V + p.n + '_cheer'); if (!im) continue; const w = h * im.naturalWidth / im.naturalHeight, up0 = Math.min(1, t * 2); ctx.save(); ctx.translate(W * p.x, H0 + h * (1 - up0) - Math.abs(Math.sin(beat)) * 14); ctx.rotate(Math.sin(beat) * .07 * (p.x < .5 ? 1 : -1)); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); } };
    live = { cache, get t() { return (performance.now() - t0) / 1000; }, poke(x, y) { let hit = null, best = 1e18; for (const o of L) { if (o.still) continue; const b = o.b, a = (b.x1 - b.x0) * (b.y1 - b.y0); if (x > b.x0 - 20 && x < b.x1 + 20 && y > b.y0 - 20 && y < b.y1 + 20 && a < best) { best = a; hit = o; } } tone(step++, .15); if (!hit) return; if (hit.y > -40) hit.v = -760; if (hit.s) { const S = STAMPS.find(k => k[0] === hit.s.img); if (S) call(S[1]); } }, end() { cancelAnimationFrame(raf); } };
    cache(); showLine(); sing(); sync(); raf = requestAnimationFrame(frame);
  }
  function stopLive() { if (!live) return; live.end(); live = null; document.body.classList.remove('live'); if (song) { const s = song; song = null; s.on = false; s.g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => s.src.forEach(x => { try { x.stop(); } catch (e) {} }), 700); } paintAll(); sync(); }
  $('#live').onclick = () => live ? stopLive() : startLive();

  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoBtn.click(); } });
  setTool('pen'); tint(); dot(); resize(); paintAll();
  for (const k of ['tino', 'coco']) for (const a of ['_dance', '_cheer']) img(V + k + a);
  // 지난번에 그리던 그림을 그대로 펴 둔다
  all().then(L => { if (L[0] && !doc.w && !cur.size) { doc = L[0]; fit(); paintAll(); sync(); } });
  window.__draw = { strokes: () => doc.strokes.length, state, get doc() { return doc; }, get live() { return !!live; }, flood, all, stop: stopLive };
})();
