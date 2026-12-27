// =====================================================================
// life.js — 살아 있는 무대 (window.LIFE). 손그림 배경에 빛·바람·동물을 얹고, 화면이 바뀔 때 별 모양으로 열고 닫음
//  · H.drawBg 를 감싸므로 게임은 그대로 두면 됨. 배경 그림마다 THEMES 에 적힌 것만 얹음
//  · 무거운 칠(색 보정·종이결·가장자리 그늘)은 화면 크기가 바뀔 때 한 번만 구워 두고, 매 프레임은 그림 한 장 + 작은 조각만 그림
//  · 느린 기기에서는 스스로 가벼워짐: q 2(전부) → 1(빛줄기·앞 빛망울 뺌) → 0(구운 배경만). 확인용 주소 ?q=0|1|2
//  로드 순서: hangul.js → life.js. 엔진(tk.js)이 없는 단독 게임·놀이터 첫 화면에서도 같이 씀
// =====================================================================
(function () {
'use strict';
const L = window.LIFE = {}, H = window.H, TAU = Math.PI * 2;
const SRC = document.currentScript ? document.currentScript.src : location.href;
const now = () => performance.now() / 1000, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
L.calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);   // 움직임 줄이기 설정
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// ---------- 화질 자동 조절 ----------
// 해상도도 같이 낮춘다 (12-27): 느린 기기는 계산보다 화면 가득 칠하는 데 시간을 쓴다. 단계가 내려가면 'tkq' 를 알리고, 게임은 캔버스 해상도만 다시 맞춘다(놀이 자리는 그대로)
L.dpr = () => Math.min(devicePixelRatio || 1, [1, 1.25, 2][Math.max(0, Math.min(2, L.q))]);
const lite = () => document.documentElement.classList.toggle('lite', L.q < 2);
const forced = new URLSearchParams(location.search).get('q');
L.q = forced !== null ? +forced : (() => { try { const v = sessionStorage.getItem('tk-q'); return v === null ? 2 : +v; } catch (e) { return 2; } })();
lite();
{
  let last = 0, sum = 0, n = 0, slow = 0;
  const watch = t => {
    const d = t - last; last = t;
    if (d > 0 && d < 400 && t > 2500) { sum += d; n++; }   // 여는 동안·화면을 떠난 동안은 세지 않음
    if (sum >= 1200) { const a = sum / n; slow = a > 25 ? slow + (a > 45 ? 2 : 1) : 0; sum = n = 0;   // 1.2초 평균이 초당 40장 아래로 두 번 이어지면(22장 아래면 바로) 한 단계 가볍게
      if (slow >= 2 && L.q > 0 && forced === null) { L.q = a > 70 ? 0 : L.q - 1; slow = 0; try { sessionStorage.setItem('tk-q', L.q); } catch (e) {} lite(); dispatchEvent(new Event('tkq')); } }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
}

// ---------- 미리 만들어 두는 작은 그림 ----------
const spr = new Map();
const memo = (k, f) => { let v = spr.get(k); if (!v) spr.set(k, v = f()); return v; };
// 부드러운 빛 덩이. c = 'r,g,b'
L.glow = c => memo('g' + c, () => { const s = mk(64, 64), g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${c},1)`); r.addColorStop(0.25, `rgba(${c},.55)`); r.addColorStop(1, `rgba(${c},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return s; });
// 네 갈래 반짝임
L.twinkle = () => memo('tw', () => { const s = mk(48, 48), g = s.getContext('2d'); g.translate(24, 24); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 4 : 23; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); return s; });
// 통통한 별 (안쪽 밝은 빛 + 얇은 진한 테)
L.star = c => memo('s' + c, () => {
  const s = mk(72, 72), g = s.getContext('2d'), [r, gr, b] = c.split(',').map(Number); g.translate(36, 38); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 15 : 29; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = `rgb(${r * .62 | 0},${gr * .55 | 0},${b * .55 | 0})`; g.stroke(); g.lineWidth = 4; g.strokeStyle = `rgb(${c})`; g.stroke();
  const d = g.createRadialGradient(-6, -8, 1, 0, 0, 30); d.addColorStop(0, '#fff'); d.addColorStop(0.55, `rgb(${c})`); d.addColorStop(1, `rgb(${c})`); g.fillStyle = d; g.fill(); return s; });
// 비눗방울
L.bubble = () => memo('bub', () => {
  const s = mk(96, 96), g = s.getContext('2d'), r = g.createRadialGradient(48, 48, 26, 48, 48, 46); r.addColorStop(0, 'rgba(255,255,255,.04)'); r.addColorStop(0.75, 'rgba(190,225,255,.22)'); r.addColorStop(0.9, 'rgba(255,190,235,.5)'); r.addColorStop(1, 'rgba(160,240,255,.65)');
  g.fillStyle = r; g.beginPath(); g.arc(48, 48, 45, 0, TAU); g.fill(); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(48, 48, 34, 3.5, 4.3); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(48, 48, 36, 0.5, 0.95); g.stroke(); return s; });
// 나무 사이로 쏟아지는 빛줄기
const beams = c => memo('b' + c, () => {
  const s = mk(320, 320), g = s.getContext('2d'); g.filter = 'blur(5px)';
  [[-0.1, .05, .5], [.1, .1, .8], [.3, .05, .45], [.46, .13, .7], [.7, .06, .4]].forEach(([x, w, a]) => { const d = g.createLinearGradient(0, 0, 0, 320); d.addColorStop(0, `rgba(${c},${a})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.beginPath(); g.moveTo(x * 320, -10); g.lineTo((x + w) * 320, -10); g.lineTo((x + w * 2.4 + .34) * 320, 330); g.lineTo((x + .3) * 320, 330); g.fill(); });
  return s; });
const cone = c => memo('c' + c, () => { const s = mk(128, 256), g = s.getContext('2d'); g.filter = 'blur(4px)'; const d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, `rgba(${c},.75)`); d.addColorStop(1, `rgba(${c},.05)`); g.fillStyle = d; g.beginPath(); g.moveTo(58, 0); g.lineTo(70, 0); g.lineTo(122, 250); g.lineTo(6, 250); g.fill(); return s; });
const aurora = () => memo('au', () => {
  const s = mk(512, 160), g = s.getContext('2d');
  for (let x = 0; x < 512; x += 2) { const y = 60 + Math.sin(x * TAU / 512) * 22 + Math.sin(x * 3 * TAU / 512) * 9, h = 74 + Math.sin(x * 5 * TAU / 512) * 18, a = .22 + .14 * Math.sin(x * 7 * TAU / 512), d = g.createLinearGradient(0, y - h * .7, 0, y + h * .4); d.addColorStop(0, 'rgba(150,120,255,0)'); d.addColorStop(.5, `rgba(120,200,255,${a * .8})`); d.addColorStop(.82, `rgba(140,255,205,${a * 1.5})`); d.addColorStop(1, 'rgba(140,255,205,0)'); g.fillStyle = d; g.fillRect(x, 0, 2, 160); }
  return s; });
// 종이결: 크게 늘린 배경 그림이 흐려 보이지 않게 화면 해상도의 잔결을 얹음
const grain = () => memo('grain', () => { const s = mk(192, 192), g = s.getContext('2d'), d = g.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); g.globalAlpha = .08; g.strokeStyle = '#fff'; for (let i = 0; i < 46; i++) { const x = Math.random() * 192, y = Math.random() * 192; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y - 9); g.stroke(); } return s; });

// ---------- 배경마다 얹을 것 ----------
//  sun [u,v] 빛이 오는 곳 · tint 빛 색 · edge 가장자리 그늘 · sea [u0,v0,u1,v1] 물 자리(그림 좌표) · 나머지는 아래 A 의 이름과 개수
const THEMES = {
  bg_pk_forest: { sun: [.2, 0], tint: '255,244,180', edge: '24,58,30', beams: 1, motes: [16, '255,250,200'], butterfly: 2, leaf: 5 },
  bg_pk_beach: { sun: [.8, 0], tint: '255,240,200', edge: '96,70,40', sea: [0, .34, 1, .53], glitter: 9, sail: 1, leap: 1, gull: 2 },
  bg_steps: { sun: [.85, 0], tint: '255,240,200', edge: '96,70,40', sea: [.72, .4, 1, .47], glitter: 6, leap: 1, gull: 2, butterfly: 1 },
  bg_sea: { sun: [.11, .14], tint: '255,238,170', edge: '40,60,90', sea: [0, .43, 1, .6], glitter: 14, sail: 1, leap: 1, sunglow: 1 },
  bg_sky: { sun: [.75, 0], tint: '255,246,200', edge: '40,84,120', beams: 1, motes: [8, '255,255,230'], butterfly: 2, gull: 2 },
  bg_garden: { sun: [.25, 0], tint: '255,246,190', edge: '70,46,20', beams: 1, motes: [12, '255,250,200'], butterfly: 3 },
  bg_stars: { sun: [.8, .12], tint: '200,190,255', edge: '6,8,34', aurora: 1, shoot: 1, firefly: 14 },
  bg_pk_night: { sun: [.8, .12], tint: '200,190,255', edge: '6,8,34', aurora: 1, shoot: 1, firefly: 14 },
  bg_band: { sun: [.5, 0], tint: '255,214,150', edge: '34,8,40', spots: 1, motes: [16, '255,226,170'] },
  bg_bath: { sun: [.12, .15], tint: '255,250,220', edge: '40,90,120', beams: 1, soap: 9, steam: 5 },
  bg_shapes: { sun: [.4, 0], tint: '255,238,190', edge: '96,54,20', beams: 1, motes: [16, '255,240,200'] },
};
L.THEMES = THEMES;

// ---------- 굽기 ----------
const baked = [], KEEP = 4;
const bakeS = () => clamp(L.dpr(), 1, 1.5), keyOf = (name, w, h, ax, ay, s) => [name, w | 0, h | 0, ax, ay, s].join();
// 굽는 일을 네 조각으로 나눠 돌려준다: 바로 필요하면 한꺼번에(bake), 미리 구울 때는 한 조각씩(warm)
function bakeSteps(name, w, h, ax, ay, s) {
  const pad = Math.min(w, h) * .018, f = H.bgFit(name, -pad, -pad, w + pad * 2, h + pad * 2, ax, ay); if (!f) return null;
  L.bakes = (L.bakes || 0) + 1;   // 시험용: 새로 구운 횟수
  const T = THEMES[name], cv = mk((w + pad * 2) * s, (h + pad * 2) * s), g = cv.getContext('2d'); g.setTransform(s, 0, 0, s, pad * s, pad * s);
  const R = Math.hypot(w, h), full = () => g.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
  return { b: { key: keyOf(name, w, h, ax, ay, s), cv, pad, f }, steps: [
    () => { g.imageSmoothingQuality = 'high'; g.drawImage(f.im, f.dx, f.dy, f.dw, f.dh); },
    () => { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .28; g.fillStyle = '#ff9a3c'; if (!/night|stars|band/.test(name)) full();   // 색을 조금 더 따뜻하고 진하게
      g.globalAlpha = 1; const d = g.createRadialGradient(w * T.sun[0], h * T.sun[1], 0, w * T.sun[0], h * T.sun[1], R * .75); d.addColorStop(0, `rgba(${T.tint},.75)`); d.addColorStop(1, `rgba(${T.tint},0)`); g.fillStyle = d; full(); },
    () => { g.globalCompositeOperation = 'source-over'; const d = g.createRadialGradient(w / 2, h * .48, R * .3, w / 2, h * .5, R * .62); d.addColorStop(0, `rgba(${T.edge},0)`); d.addColorStop(1, `rgba(${T.edge},.4)`); g.fillStyle = d; full(); },
    () => { g.globalCompositeOperation = 'overlay'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, cv.width, cv.height); }] };
}
const keep = b => { baked.unshift(b); if (baked.length > KEEP) baked.pop(); return b; };
function bake(name, w, h, ax, ay, s) {
  const key = keyOf(name, w, h, ax, ay, s), hit = baked.findIndex(b => b.key === key);
  if (hit >= 0) { const b = baked[hit]; if (hit) { baked.splice(hit, 1); baked.unshift(b); } return b; }
  const j = bakeSteps(name, w, h, ax, ay, s); if (!j) return null; j.steps.forEach(f => f()); return keep(j.b);
}
// 곧 나올 배경(절정 장면·그림책 바다)은 놀이 시작 1초 뒤부터 한가할 때 한 조각씩 미리 굽는다: 처음 나오는 순간 멈칫하지 않게 (12-27). 배경·위치는 finale.js 의 bg·ay, 각 게임의 drawBg 와 같아야 한다
const NEXT = { bath: [['bg_sea', .5, .2]], boat: [['bg_sea', .5, .2]], shapes: [['bg_sky', .5, .6]], blow: [['bg_sky', .5, 0]], stars: [['bg_stars', .5, 0]], book: [['bg_sea', .5, .45], ['bg_pk_forest', .5, .6]], meet: [['bg_sea', .5, .45], ['bg_pk_forest', .5, .6]] }[location.pathname.split('/').slice(-2)[0]] || [];
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 60);
let warmT = 0; function warmSoon() { clearTimeout(warmT); if (NEXT.length) warmT = setTimeout(warm, 1000); }
async function warm() {
  const w = TK.W, h = TK.H, s = bakeS(); if (w < 2) return;
  for (const [name, ax, ay] of NEXT) {
    const key = keyOf(name, w, h, ax, ay, s), have = () => baked.some(b => b.key === key); if (have()) continue;
    let j = null; for (let i = 0; i < 40 && !(j = bakeSteps(name, w, h, ax, ay, s)); i++) await new Promise(r => setTimeout(r, 250)); if (!j) continue;   // 그림을 받는 중이면 기다림
    try { await j.b.f.im.decode(); } catch (e) {}
    for (const f of j.steps) { await new Promise(r => idle(r)); if (w !== TK.W || h !== TK.H || s !== bakeS()) return warmSoon(); f(); }
    if (!have()) { baked.push(j.b); if (baked.length > KEEP) baked.splice(KEEP - 1, 1); }
  }
}
warmSoon(); addEventListener('tkq', warmSoon); addEventListener('resize', warmSoon);

// ---------- 움직이는 것들 ----------
let px = 0, py = 0, tx = 0, ty = 0, beatC = '255,214,150', beatA = 0, stormT = -99;
addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true, capture: true });
addEventListener('pointerdown', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true, capture: true });
const state = {};
const pic = n => H.picImg(n), obj = n => H.lazyImg(n);
const img = (c, im, x, y, h, flip = 1, rot = 0, sx = 1) => { const w = h * im.naturalWidth / im.naturalHeight; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(flip * sx, 1); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); };
const A = {
  beams(c, S, n, t, dt, w, h, f, T, al) { if (L.q < 2) return; c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * (.2 + .06 * Math.sin(t * .6)); c.drawImage(beams(T.tint), w * (-.06 + .025 * Math.sin(t * .17)), 0, Math.max(w, h) * 1.02, h * 1.02); c.globalCompositeOperation = 'source-over'; },
  sunglow(c, S, n, t, dt, w, h, f, T, al) { const p = f.pt(.108, .15), r = Math.min(w, h) * (.36 + .03 * Math.sin(t * 1.4)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * .55; c.drawImage(L.glow('255,214,110'), p.x - r, p.y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; },
  motes(c, S, [n, col], t, dt, w, h, f, T, al) {
    const a = S.motes || (S.motes = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), s: rand(.4, 1), p: rand(0, 6) }))), im = L.glow(col), u = Math.min(w, h) * .016; c.globalCompositeOperation = 'lighter';
    a.forEach(m => { m.y -= dt * .012 * m.s; m.x += Math.sin(t * .4 + m.p) * dt * .012; if (m.y < -.03) { m.y = 1.02; m.x = Math.random(); } const r = u * m.s; c.globalAlpha = al * (.35 + .35 * Math.sin(t * 1.6 + m.p)); c.drawImage(im, m.x * w - r, m.y * h - r, r * 2, r * 2); });
    c.globalCompositeOperation = 'source-over'; },
  firefly(c, S, n, t, dt, w, h, f, T, al) {
    const a = S.fly || (S.fly = Array.from({ length: n }, () => ({ x: Math.random(), y: rand(.62, .97), p: rand(0, 9), v: rand(.3, .8) }))), im = L.glow('214,255,140'), u = Math.min(w, h) * .02; c.globalCompositeOperation = 'lighter';
    a.forEach(m => { const k = Math.max(0, Math.sin(t * m.v * 1.7 + m.p)); if (k < .05) return; const x = (m.x + Math.sin(t * .23 * m.v + m.p) * .05) * w, y = (m.y + Math.sin(t * .5 * m.v + m.p * 2) * .03) * h; c.globalAlpha = al * k; c.drawImage(im, x - u, y - u, u * 2, u * 2); });
    c.globalCompositeOperation = 'source-over'; },
  aurora(c, S, n, t, dt, w, h, f, T, al) { if (L.q < 1 || (window.FIN && FIN.kind === 'night')) return;   /* 화면 폭을 덮는 빛 겹치기라 가장 무거움: 고래 비행 장면에선 뺌, 1단계에선 한 겹만 */
    const im = aurora(), W2 = Math.max(w, 700); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < (L.q > 1 ? 2 : 1); k++) { const off = ((t * (k ? 9 : -6)) % W2 + W2) % W2; c.globalAlpha = al * (.4 + .15 * Math.sin(t * .5 + k * 2)); for (let i = -1; i < 1; i++) c.drawImage(im, off + i * W2, h * (.02 + k * .1), W2, h * .42); } c.globalCompositeOperation = 'source-over'; },
  shoot(c, S, n, t, dt, w, h, f, T, al) {
    const a = S.shoot || (S.shoot = []), storm = t - stormT < 3; S.shT = (S.shT === undefined ? 3 : S.shT) - dt * (storm ? 22 : 1); if (S.shT <= 0) { S.shT = rand(4, 8); a.push({ x: rand(.2, 1.05), y: rand(-.02, .22), l: 0, s: rand(.7, 1.2) }); }
    c.lineCap = 'round'; for (let i = a.length - 1; i >= 0; i--) { const m = a[i]; m.l += dt / .8; if (m.l > 1) { a.splice(i, 1); continue; } const x = m.x * w - m.l * w * .34 * m.s, y = m.y * h + m.l * h * .26 * m.s, len = w * .1 * m.s, k = Math.sin(Math.PI * m.l), d = c.createLinearGradient(x, y, x + len, y - len * .5); d.addColorStop(0, 'rgba(255,255,235,1)'); d.addColorStop(1, 'rgba(180,200,255,0)'); c.globalAlpha = al * k; c.strokeStyle = d; c.lineWidth = Math.max(2, h * .005); c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y - len * .5); c.stroke(); const r = h * .018; c.drawImage(L.glow('255,255,230'), x - r, y - r, r * 2, r * 2); } },
  glitter(c, S, n, t, dt, w, h, f, T, al) {
    const a = S.gl || (S.gl = Array.from({ length: n }, () => ({ l: Math.random() }))), [u0, v0, u1, v1] = T.sea, im = L.twinkle(); c.globalCompositeOperation = 'lighter';
    a.forEach(m => { m.l += dt / .9; if (m.l > 1 || m.u === undefined) { m.l %= 1; m.u = rand(u0, u1); m.v = rand(v0, v1); m.s = rand(.5, 1.2); } const p = f.pt(m.u, m.v), r = Math.min(w, h) * .014 * m.s * Math.sin(Math.PI * m.l); if (p.x < 0 || p.x > w) return; c.globalAlpha = al * .9; c.drawImage(im, p.x - r * 1.5, p.y - r, r * 3, r * 2); }); c.globalCompositeOperation = 'source-over'; },
  gull(c, S, n, t, dt, w, h, f, T, al) { const im = obj('o_gull'); if (!im) return; c.globalAlpha = al; for (let i = 0; i < n; i++) { const p = ((t * (.022 + i * .009) + i * .55 + .1) % 1.3) - .15; img(c, im, w * (1.1 - p * 1.2) + 0, h * (.13 + i * .07) + Math.sin(t * 1.3 + i * 2) * h * .018, Math.min(w, h) * (.07 - i * .018), 1, Math.sin(t * 1.3 + i * 2 + 1) * .1, 1); } },
  sail(c, S, n, t, dt, w, h, f, T, al) { const im = obj('o_toyboat'); if (!im) return; const p = ((t * .008 + .25) % 1.3) - .15, q = f.pt(0, T.sea[1]), s = Math.min(w, h) * .075; c.globalAlpha = al * .95; img(c, im, p * w, q.y - s * .28 + Math.sin(t * 1.5) * s * .04, s, 1, Math.sin(t * 1.1) * .05); },
  // 멀리서 고래·돌고래가 풀쩍: 물 위로 나온 부분만 보임
  leap(c, S, n, t, dt, w, h, f, T, al) {
    const m = S.leap || (S.leap = { w: 2.5 }); m.w -= dt; if (m.w > 0) return;
    if (!m.k) { m.k = pick(['돌고래', '범고래', '남방큰돌고래', '혹등고래', '분홍돌고래']); m.u = rand(T.sea[0] + .06, T.sea[2] - .06); m.d = Math.random() < .5 ? 1 : -1; m.t = 0; }
    const im = pic(m.k); if (!im) return; m.t += dt / 1.5; const p = f.pt(m.u, T.sea[1] + (T.sea[3] - T.sea[1]) * .45); if (m.t >= 1 || p.x < 0 || p.x > w) { m.k = null; m.w = rand(5, 10); return; }
    const s = Math.min(w, h) * .13, a = m.t * Math.PI, face = m.k === '범고래' ? -1 : 1, x = p.x + (m.t - .5) * s * 1.6 * m.d, y = p.y + s * .35 - Math.sin(a) * s * 1.05;
    c.save(); c.beginPath(); c.rect(0, 0, w, p.y); c.clip(); c.globalAlpha = al; img(c, im, x, y, s * .72, m.d * face, (m.t - .5) * 1.5 * m.d); c.restore();
    [.12, .82].forEach(q => { const k = (m.t - q) / .18; if (k < 0 || k > 1) return; c.globalAlpha = al * (1 - k); c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const g = -Math.PI * (.15 + i * .117), r = s * (.1 + k * .32); c.beginPath(); c.arc(p.x + (q - .5) * s * 1.2 * m.d + Math.cos(g) * r, p.y + Math.sin(g) * r + k * k * s * .25, s * .035, 0, TAU); c.fill(); } }); },
  butterfly(c, S, n, t, dt, w, h, f, T, al) { const im = pic('나비'); if (!im) return; c.globalAlpha = al; const s = Math.min(w, h) * .055; for (let i = 0; i < n; i++) { const a = t * .16 + i * 2.4; img(c, im, w * (.5 + .46 * Math.sin(a * 1.1 + i)), h * (.32 + .16 * Math.sin(a * 2.3 + i * 3)) + Math.sin(t * 5 + i) * s * .15, s * (1 - i * .15), 1, Math.cos(a * 1.1 + i) * .3, .35 + .65 * Math.abs(Math.sin(t * 7 + i * 1.7))); } },
  leaf(c, S, n, t, dt, w, h, f, T, al) { const a = S.leaf || (S.leaf = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), p: rand(0, 6), c: pick(['#8fc75a', '#b9d65c', '#e8c24f']) }))), s = Math.min(w, h) * .011; c.globalAlpha = al * .85; a.forEach(m => { m.y += dt * .045; m.x += Math.sin(t * .9 + m.p) * dt * .05; if (m.y > 1.03) { m.y = -.03; m.x = Math.random(); } c.fillStyle = m.c; c.beginPath(); c.ellipse(m.x * w, m.y * h, s * 1.5, s * (.3 + .5 * Math.abs(Math.sin(t * 2 + m.p))), t + m.p, 0, TAU); c.fill(); }); },
  soap(c, S, n, t, dt, w, h, f, T, al) { const a = S.soap || (S.soap = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), s: rand(.5, 1.3), p: rand(0, 6) }))), im = L.bubble(); c.globalAlpha = al * .8; a.forEach(m => { m.y -= dt * .05 * m.s; if (m.y < -.08) { m.y = 1.05; m.x = Math.random(); } const r = Math.min(w, h) * .026 * m.s; c.drawImage(im, (m.x + Math.sin(t * .8 + m.p) * .02) * w - r, m.y * h - r, r * 2, r * 2); }); },
  steam(c, S, n, t, dt, w, h, f, T, al) { if (L.q < 1) return; const im = L.glow('255,255,255'); for (let i = 0; i < n; i++) { const p = (t * .09 + i / n) % 1, r = Math.min(w, h) * (.09 + p * .14); c.globalAlpha = al * .3 * Math.sin(Math.PI * p); c.drawImage(im, w * (.3 + .1 * i) + Math.sin(t * .5 + i * 2) * w * .03 - r, h * (.72 - p * .5) - r, r * 2, r * 2); } },
  spots(c, S, n, t, dt, w, h, f, T, al) { beatA = Math.max(0, beatA - dt * 1.6); if (L.q < 1) return; c.globalCompositeOperation = 'lighter'; ['255,220,160', '160,200,255', '255,160,220'].forEach((col, i) => { const x = w * (.22 + i * .28), rot = Math.sin(t * (.5 + i * .13) + i * 2) * .28; c.save(); c.translate(x, -h * .04); c.rotate(rot); c.globalAlpha = al * (.17 + beatA * .3); c.drawImage(cone(beatA > .02 ? beatC : col), -h * .24, 0, h * .48, h * 1.02); c.restore(); }); c.globalCompositeOperation = 'source-over'; },
};
const ORDER = ['beams', 'sunglow', 'aurora', 'shoot', 'spots', 'glitter', 'sail', 'leap', 'steam', 'gull', 'butterfly', 'leaf', 'soap', 'firefly', 'motes'];
let lastName = '', lastT = 0;
// 배경 위에 얹는 것만 (배경을 스스로 그리는 달리기·정원용)
L.ambient = (c, name, w, h, f) => {
  const T = THEMES[name]; if (!T || L.q < 0) return;
  const S = state[name] || (state[name] = { t: now() }), t = now(), dt = window.__paused || L.calm ? 0 : Math.min(.05, t - S.t); S.t = t; lastName = name; lastT = t;
  if (L.q === 0) return;
  f = f || { pt: (u, v) => ({ x: u * w, y: v * h }) };
  const al = c.globalAlpha; c.save(); for (const k of ORDER) if (T[k]) { A[k](c, S, T[k], t, dt, w, h, f, T, al); c.globalAlpha = al; } c.restore();
};
if (H && H.drawBg) {
  const plain = H.drawBg;
  H.drawBg = (c, name, x, y, w, h, ax = .5, ay = .5) => {
    if (!THEMES[name] || w < 2 || h < 2) return plain(c, name, x, y, w, h, ax, ay);
    const b = bake(name, w, h, ax, ay, bakeS()); if (!b) return null;   // 배율은 화면 해상도로 고정: 지금 확대율(getTransform)로 구우면 칭찬 장면에서 화면이 당겨지는 동안 매 장면 새로 구워 0.15초씩 멈췄다 (12-27)
    const t = now(), k = L.calm ? 0 : 1; px += (tx - px) * .04; py += (ty - py) * .04;   // 손끝을 따라 배경이 아주 조금 움직여 깊이가 생김
    const ox = x - b.pad * clamp(px * 1.3 + Math.sin(t * .21) * .35, -1, 1) * k, oy = y - b.pad * clamp(py * 1.3 + Math.sin(t * .27) * .35, -1, 1) * k;
    c.drawImage(b.cv, ox - b.pad, oy - b.pad, w + b.pad * 2, h + b.pad * 2);
    const f = { im: b.f.im, dx: b.f.dx + ox, dy: b.f.dy + oy, dw: b.f.dw, dh: b.f.dh }; f.pt = (u, v) => ({ x: f.dx + u * f.dw, y: f.dy + v * f.dh });
    c.save(); c.translate(x, y); L.ambient(c, name, w, h, { pt: (u, v) => { const p = f.pt(u, v); return { x: p.x - x, y: p.y - y }; } }); c.restore();
    return f;
  };
}
// 맨 앞: 초점이 나간 빛망울이 천천히 지나감 (엔진 게임만, tk.js 가 부름)
const bokeh = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: rand(.6, 1.4), p: i }));
L.front = (c, w, h) => {
  const T = THEMES[lastName]; if (!T || L.q < 2 || now() - lastT > .5) return;
  const im = L.glow(T.tint), t = now(); c.save(); c.globalCompositeOperation = 'lighter';
  bokeh.forEach(b => { const r = Math.min(w, h) * .085 * b.s; c.globalAlpha = .1 + .05 * Math.sin(t * .7 + b.p); c.drawImage(im, (((b.x + t * .008 * b.s) % 1.2) - .1) * w - r, (b.y + Math.sin(t * .2 + b.p) * .05) * h - r, r * 2, r * 2); });
  c.restore();
};
L.beat = c => { beatC = c; beatA = 1; };        // 실로폰: 친 색으로 조명이 번쩍
L.meteors = () => { stormT = now(); };          // 별자리 완성: 별똥별이 쏟아짐

// ---------- 별 모양으로 열고 닫기 ----------
let ov = null, raf = 0;
function overlay() { if (!ov) { ov = mk(1, 1); ov.setAttribute('aria-hidden', 'true'); ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20'; document.body.appendChild(ov); } ov.width = Math.ceil(innerWidth / 1.5); ov.height = Math.ceil(innerHeight / 1.5); ov.style.display = 'block'; return ov; }
function hole(p, x, y, col) {
  const g = ov.getContext('2d'), w = ov.width, h = ov.height, R = Math.hypot(w, h) * 1.25 * p; g.globalCompositeOperation = 'source-over'; g.fillStyle = col; g.fillRect(0, 0, w, h); if (p <= 0) return;
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + (1 - p) * 1.2, r = i % 2 ? R * .56 : R; g.lineTo(x * w + Math.cos(a) * r, y * h + Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = R * .16; g.stroke(); g.fill();
}
// open: 별이 커지며 화면이 열림 / 아니면 별이 작아지며 닫힘. x,y = 0~1
L.iris = (open, o = {}) => {
  cancelAnimationFrame(raf); overlay(); const x = o.x == null ? .5 : o.x, y = o.y == null ? .5 : o.y, col = o.color || '#ffc93c', ms = L.calm ? 1 : o.ms || 560, t0 = performance.now(); let done = false;
  const fin = () => { if (done) return; done = true; if (open) ov.style.display = 'none'; if (o.done) o.done(); };
  hole(open ? 0 : 1, x, y, col); setTimeout(fin, ms + 120);   // 화면 갱신이 멈춰 있어도 반드시 끝남
  const step = t => { const k = clamp((t - t0) / ms, 0, 1); hole(open ? k * k : 1 - ease(k), x, y, col); if (k < 1 && !done) raf = requestAnimationFrame(step); else fin(); }; raf = requestAnimationFrame(step);
};
L.cover = col => { overlay(); hole(0, .5, .5, col || '#ffc93c'); };
addEventListener('pageshow', e => { if (e.persisted && ov) { cancelAnimationFrame(raf); ov.style.display = 'none'; } });   // 뒤로 돌아왔을 때 닫힌 채 남지 않게
if (!window.LIFE_HUB) {   // 놀이 화면: 읽는 동안 가렸다가 별로 열기 (늦어도 1.2초)
  L.cover(); let opened = false; const go = () => { if (!opened) { opened = true; L.iris(true); } };
  if (document.readyState === 'complete') go(); else addEventListener('load', go); setTimeout(go, 1200);
}
})();
