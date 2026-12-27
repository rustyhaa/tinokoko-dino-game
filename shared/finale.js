// =====================================================================
// finale.js — 놀이 한 판의 절정 장면 (window.FIN). 방금 만난 친구들과 티노·코코가 주인공인 7초짜리 놀이 장면
//  FIN.run(종류, { friends: [단어…], word, letters }, 끝나면())  종류: voyage(항해) surf(욕조 서핑) train(기차) balloon(방울 비행) night(고래 타고 밤하늘) parade(행진)
//  · 첫 판과 그 뒤 한 판 걸러 나옴. 안 나오는 판이면 끝나면() 을 바로 부름
//  · 보기만 하는 영상이 아님: 친구를 톡 하면 폴짝 뛰며 이름을 읽고, 빈 곳을 톡 하면 장면마다 다른 일이 생김. 실패·글 안내 없음
//  · 별 모양으로 열리고 닫힘. 다 열린 동안은 뒤의 놀이 화면을 그리지 않아 무겁지 않음
//  로드 순서: tk.js·hangul.js·life.js 다음. 엔진(tk.js)이 FIN.update/draw/down 을 부름. 확인용 ?fin=1(매번) ?fin=0(안 나옴)
// =====================================================================
(() => {
'use strict';
const HG = window.H, F = window.FIN = { on: false, full: false, kind: null }, { ctx, sfx, tone, noise, rand, clamp, ell } = TK, TAU = Math.PI * 2;
const force = new URLSearchParams(location.search).get('fin'), DUR = 7.4, OPEN = 0.65, CLOSE = 0.5;
let S = null, count = 0, W = 0, Hh = 0, u = 50, port = false;
const LEFT = new Set('고래 기차 대왕고래 물고기 벌 범고래 스테고사우루스 스피노사우루스 안킬로사우루스 일각고래 트리케라톱스 프테라노돈 향유고래 오리'.split(' '));   // 그림이 왼쪽을 보는 친구 (나아가는 오른쪽으로 뒤집음)
const wave = (x, k, t) => Math.sin(x / u * 0.55 + t * 1.5 + k) * u * 0.16 + Math.sin(x / u * 1.2 - t * 1.1 + k * 2) * u * 0.07;

// ---------- 그림 도우미 ----------
function pic(w, x, yb, h, rot = 0, sx = 1, sy = 1) { ctx.save(); ctx.translate(x, yb); if (rot) ctx.rotate(rot); ctx.scale((LEFT.has(w) ? -1 : 1) * sx, sy); HG.drawPic(ctx, w, h); ctx.restore(); }
function obj(n, x, yb, h, rot = 0, a = 1) { const im = HG.lazyImg(n); if (!im) return; const w = h * im.naturalWidth / im.naturalHeight; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, yb); if (rot) ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
function sea(y, k, sp, top, bot) {   // 물결 한 겹 (화면 아래까지)
  ctx.beginPath(); ctx.moveTo(0, Hh); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, y + wave(x + S.t * u * sp, k, S.t)); ctx.lineTo(W + 20, Hh); ctx.closePath(); ctx.fillStyle = TK.grad(y - u * 0.3, y + u * 2.4, top, bot); ctx.fill();
  ctx.beginPath(); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, y + wave(x + S.t * u * sp, k, S.t)); ctx.lineWidth = u * 0.07; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
}
const bubble = (x, y, r) => { if (window.LIFE) { ctx.drawImage(LIFE.bubble(), x - r, y - r, r * 2, r * 2); } else { ell(x, y, r, r); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill(); } };
// 배우: 매 프레임 자리를 적어 두면 톡 판정에 씀
function actor(a, x, yb, h, rot = 0) { a.x = x; a.yb = yb; a.h = h; const j = TK.hopY(a.hop, h * 0.55); if (a.twin) TK.twin(a.w, a.hop >= 0 ? 'cheer' : a.run ? 'idle' : 'happy', x, yb - j, h, { rot, hop: a.hop, face: 'right', run: !!a.run && a.hop < 0 }); else pic(a.w, x, yb - j, h, rot + (a.hop >= 0 ? Math.sin(a.hop * TAU) * 0.12 : 0)); }
const T0 = () => S.cast[0], T1 = () => S.cast[1], pals = () => S.cast.slice(2);
// 뛰어오르는 고래: { w, x, t(0~1), h }
function leap(w, x, h, dur = 1.5) { if (S.leaps.length < 6) S.leaps.push({ w, x, h, t: 0, dur, sp: 0 }); }
function drawLeaps(y) { S.leaps.forEach(l => { const q = l.t, up = Math.sin(Math.PI * q) * l.h * 1.9; ctx.save(); ctx.beginPath(); ctx.rect(-W, -Hh, W * 3, Hh + y + u * 0.12); ctx.clip(); pic(l.w, l.x + (q - 0.5) * u * 3.2, y + l.h * 0.6 - up, l.h, (q - 0.5) * 1.5); ctx.restore(); }); }
function stepLeaps(dt, y) { S.leaps.forEach(l => { l.t += dt / l.dur; const x = l.x + (l.t - 0.5) * u * 3.2; if (l.sp === 0 && l.t > 0.12) { l.sp = 1; TK.drops(x, y, [200, 236, 255], 10, 1.3); } if (l.sp === 1 && l.t > 0.86) { l.sp = 2; TK.drops(x, y, [200, 236, 255], 14, 1.5); sfx.splash(); } }); S.leaps = S.leaps.filter(l => l.t < 1); }
const puff = (x, y, r, c = '255,255,255') => { if (S.puffs.length < 40) S.puffs.push({ x, y, r, c, t: 0, vx: rand(-0.4, 0.2) * u, vy: -rand(0.8, 1.4) * u }); };
function drawPuffs() { S.puffs.forEach(p => { ell(p.x, p.y, p.r * (1 + p.t * 1.8), p.r * (1 + p.t * 1.6)); ctx.fillStyle = `rgba(${p.c},${0.8 * (1 - p.t)})`; ctx.fill(); }); }
const glide = (t, a, b) => TK.ease(clamp((t - a) / (b - a), 0, 1));
const inOut = t => (1 - glide(t, 0.1, 1.7)) * -1 + Math.pow(clamp((t - DUR + 1.1) / 1.1, 0, 1), 2);   // -1(왼쪽 밖) → 0(가운데) → 1(오른쪽 밖)

// ---------- 장면 ----------
const SCN = {
  voyage: {
    start() { sfx.horn(); S.next = 1; }, bg: 'bg_sea', ay: 0.2,
    update(dt) { S.next -= dt; const y = Hh * 0.56; if (S.next <= 0) { S.next = 0.95; leap(TK.pick(S.sea), W * rand(0.14, 0.9), u * rand(1.3, 1.9)); if (Math.random() < 0.4) sfx.spout(); } stepLeaps(dt, y); },
    draw() {
      const t = S.t, x = W * 0.5 + inOut(t) * (W * 0.5 + u * 5), y = Hh * 0.735 + wave(x, 1, t) * 0.8, rot = Math.sin(t * 1.5) * 0.045, w = u * (port ? 6.6 : 7.4);
      sea(Hh * 0.56, 0, 0.5, '#5fcfe0', '#3db4d6'); drawLeaps(Hh * 0.56 + u * 0.05); sea(Hh * 0.64, 3, 1.1, '#43bddb', '#2b98cc');
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const hull = HG.lazyImg('o_boat_hull'), sail = HG.lazyImg('o_boat_sail'), hh = w * 152 / 320, deck = -hh * 0.62;
      if (sail) { const sh = w * 0.62; ctx.save(); ctx.scale(1 + Math.sin(t * 2.6) * 0.05, 1); ctx.drawImage(sail, -sh * 0.04, deck - sh * 0.95, sh * 206 / 320, sh); ctx.restore(); }
      ctx.restore();
      const at = (fx, fy) => ({ x: x + fx * Math.cos(rot) - (deck + fy) * Math.sin(rot), y: y + fx * Math.sin(rot) + (deck + fy) * Math.cos(rot) }), ps = pals(), th = w * 0.33;
      { let q = at(-w * 0.4, u * 0.55); actor(T0(), q.x, q.y, th, rot); q = at(w * 0.41, u * 0.55); actor(T1(), q.x, q.y, th, rot); }
      ps.forEach((a, i) => { const q = at((i - (ps.length - 1) / 2) * w * 0.6 / Math.max(3, ps.length), u * 0.3); actor(a, q.x, q.y - TK.bob(i, u * 0.08, 5), w * 0.19, rot); });
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (hull) ctx.drawImage(hull, -w * 0.54, deck - hh * 0.08, w * 1.08, hh * 1.08); ctx.restore();
      sea(Hh * 0.79, 6, 1.9, '#31a5d4', '#1c6fb0'); if (Math.random() < 0.5) TK.foam(x + w * 0.5, y + u * 0.2, 1);
    },
    tap(x) { leap(TK.pick(S.sea), x, u * 2, 1.3); sfx.whoosh(); },
  },
  surf: {
    start() { sfx.splash(); S.next = 0.8; }, bg: 'bg_sea', ay: 0.2,
    update(dt) { S.next -= dt; const y = Hh * 0.58; if (S.next <= 0) { S.next = 0.8; leap(TK.pick(S.sea), W * rand(0.1, 0.9), u * rand(1.2, 1.7)); } stepLeaps(dt, y); if (S.bub.length < 16 && Math.random() < dt * 9) S.bub.push({ x: rand(0, W), y: Hh * 0.95, r: rand(0.2, 0.6) * u, v: rand(1, 2) * u, p: rand(0, 6) }); S.bub.forEach(b => { b.y -= b.v * dt; b.x += Math.sin(S.t * 2 + b.p) * u * dt * 0.5; }); S.bub = S.bub.filter(b => b.y > -b.r); },
    draw() {
      const t = S.t, w = u * (port ? 5.4 : 5.6), x = W * 0.5 + inOut(t) * (W * 0.5 + u * 5) + Math.sin(t * 1.1) * u * 0.9, crest = Math.sin(t * 1.9), y = Hh * 0.75 - crest * u * 0.85, rot = Math.cos(t * 1.9) * -0.2, h = w * 187 / 288;
      sea(Hh * 0.58, 0, 0.7, '#7fdcea', '#4fc0dd'); drawLeaps(Hh * 0.58 + u * 0.05);
      // 욕조를 밀어 올리는 큰 파도
      ctx.beginPath(); ctx.moveTo(0, Hh); for (let k = 0; k <= W + 20; k += 20) { const d = (k - x + u * 0.6) / (u * 3.6); ctx.lineTo(k, Hh * 0.78 + wave(k + t * u, 2, t) - Math.exp(-d * d) * u * (1.1 + crest * 0.85)); } ctx.lineTo(W + 20, Hh); ctx.closePath(); ctx.fillStyle = TK.grad(Hh * 0.6, Hh, '#4cc3e2', '#1f82c0'); ctx.fill();
      ctx.beginPath(); for (let k = -20; k <= W + 20; k += 20) { const d = (k - x + u * 0.6) / (u * 3.6); ctx.lineTo(k, Hh * 0.78 + wave(k + t * u, 2, t) - Math.exp(-d * d) * u * (1.1 + crest * 0.85)); } ctx.lineWidth = u * 0.12; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
      const tub = HG.lazyImg('o_tub'), at = (fx, fy) => ({ x: x + fx * Math.cos(rot) - fy * Math.sin(rot), y: y + fx * Math.sin(rot) + fy * Math.cos(rot) });
      { let q = at(-w * 0.2, -h * 0.36); actor(T0(), q.x, q.y, w * 0.5, rot); q = at(w * 0.2, -h * 0.36); actor(T1(), q.x, q.y, w * 0.5, rot); }
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      if (tub) ctx.drawImage(tub, 0, tub.naturalHeight * 0.17, tub.naturalWidth, tub.naturalHeight * 0.83, -w / 2, -h * 0.83, w, h * 0.83);
      ctx.restore();
      { let q = at(-w * 0.36, -h * 0.58); obj('o_foam', q.x, q.y, w * 0.24, rot); q = at(w * 0.35, -h * 0.6); obj('o_foam', q.x, q.y, w * 0.2, rot); }
      const ps = pals(); ps.forEach((a, i) => { const s = i % 2 ? 1 : -1, px = x + s * u * (port ? 2.9 : 4.4 + (i >> 1) * 1.8); bubble(px, Hh * 0.6 + Math.sin(t * 2 + i) * u * 0.25 - u * 0.75, u * 1.15); actor(a, px, Hh * 0.6 + Math.sin(t * 2 + i) * u * 0.25, u * 1.45, Math.sin(t * 2 + i) * 0.1); });
      sea(Hh * 0.88, 6, 2.2, '#2f9fd2', '#1c6fb0'); S.bub.forEach(b => bubble(b.x, b.y, b.r));
      if (Math.random() < 0.6) TK.foam(x - w * 0.45, y - u * 0.1, 1);
    },
    tap(x) { leap(TK.pick(S.sea), x, u * 1.9, 1.3); for (let i = 0; i < 5 && S.bub.length < 24; i++) S.bub.push({ x: x + rand(-1, 1) * u, y: Hh * 0.85, r: rand(0.2, 0.5) * u, v: rand(1.5, 3) * u, p: rand(0, 6) }); sfx.splash(); },
  },
  train: {
    toot() { S.toot = 1; [659, 784].forEach(f => { tone(f, 0, 0.18, 'square', 0.035); tone(f, 0.24, 0.5, 'square', 0.035); }); },
    start() { S.chug = 0; S.toot = 0; this.toot(); }, bg: 'bg_sky', ay: 0.6,
    update(dt) { S.chug -= dt; S.toot = Math.max(0, S.toot - dt); if (S.chug <= 0) { S.chug = 0.23; S.beat = (S.beat || 0) + 1; noise(0.09, S.beat % 4 ? 1500 : 700, S.beat % 4 ? 0.045 : 0.09); if (S.head) puff(S.head.x, S.head.y, u * rand(0.2, 0.32) * (S.toot ? 1.6 : 1)); } },
    draw() {
      const t = S.t, ps = pals(), cw = u * 2.25, gap = u * 0.25, len = u * 3.3 + (cw + gap) * ps.length + u * 3.1, y = Hh * (port ? 0.6 : 0.8), go = t * u * 5;
      const hill = (yy, k, sp, c) => { ctx.beginPath(); ctx.moveTo(0, Hh); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, yy + Math.sin((x + go * sp) / u * 0.35 + k) * u * 0.7 + Math.sin((x + go * sp) / u * 0.8 + k) * u * 0.2); ctx.lineTo(W + 20, Hh); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
      hill(y - u * 2.7, 1, 0.12, '#b7df8a'); { const g = u * 5; for (let k = Math.floor(go * 0.3 / g) - 1; k * g - go * 0.3 < W + g; k++) pic(k % 3 ? '나무' : TK_FAR[((k % TK_FAR.length) + TK_FAR.length) % TK_FAR.length], k * g - go * 0.3, y - u * 1.1, u * (k % 3 ? 2 : 2.6)); }
      hill(y - u * 1.0, 4, 0.55, '#8ecb63');
      ctx.fillStyle = '#c9a06a'; ctx.fillRect(0, y - u * 0.08, W, u * 0.62); ctx.fillStyle = '#7a4d2c'; for (let x = -(go % (u * 0.7)); x < W; x += u * 0.7) { TK.rr(x, y, u * 0.32, u * 0.4, u * 0.06); ctx.fill(); } ctx.fillStyle = '#8f9aa6'; ctx.fillRect(0, y + u * 0.02, W, u * 0.1); ctx.fillRect(0, y + u * 0.26, W, u * 0.08);
      ctx.fillStyle = TK.grad(y + u * 0.5, Hh, '#7cc152', '#4f9a3c'); ctx.fillRect(0, y + u * 0.5, W, Hh);
      const near = () => { for (let r = 0, yy = y + u * 1.7; yy < Hh + u * 0.6; r++, yy += u * 1.55) { const g = u * (3.1 + r * 0.3), sp = 1.15 + r * 0.28, z = 0.9 + r * 0.14; for (let k = Math.floor(go * sp / g) - 1; k * g - go * sp < W + g; k++) { const q = Math.abs(Math.sin(k * 12.9 + r * 4.1) * 43758.5) % 1, n = NEAR[Math.floor(q * NEAR.length)]; (n[0] === 'o' ? obj : pic)(n, k * g - go * sp + q * u, yy + q * u * 0.3, u * z * (n[0] === 'o' ? 0.95 : 1.15)); } } };   // 철길 앞 풀밭: 가까울수록 크고 빠르게
      near();
      const fit = len < W * 0.96, hx = fit ? W / 2 + len / 2 + inOut(t) * (W / 2 + len) : TK.lerp(u * 1.5, W + len * 0.93, clamp(t / DUR, 0, 1));   // 화면보다 길면 천천히 지나감
      const jig = k => -Math.abs(Math.sin(t * 13 + k)) * u * 0.05, wheel = x => { ell(x, y - u * 0.02, u * 0.3, u * 0.3); ctx.fillStyle = '#4b4a55'; ctx.fill(); ctx.lineWidth = u * 0.06; ctx.strokeStyle = TK.INK; ctx.stroke(); ctx.save(); ctx.translate(x, y - u * 0.02); ctx.rotate(t * 9); ctx.fillStyle = '#d9b06a'; ctx.fillRect(-u * 0.24, -u * 0.035, u * 0.48, u * 0.07); ctx.fillRect(-u * 0.035, -u * 0.24, u * 0.07, u * 0.48); ctx.restore(); };
      const car = (x, w, c, k, letter, riders) => {
        const top = y - u * 1.3 + jig(k); riders(top + u * 0.3); ctx.fillStyle = '#5a4636'; ctx.fillRect(x + w / 2, y - u * 0.4, gap, u * 0.12);
        TK.rr(x - w / 2, top, w, u * 1.15, u * 0.22); ctx.fillStyle = c; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x - w / 2 + u * 0.1, top + u * 0.12, w - u * 0.2, u * 0.13); TK.rr(x - w / 2, top, w, u * 1.15, u * 0.22); ctx.lineWidth = u * 0.07; ctx.strokeStyle = TK.INK; ctx.stroke();
        if (letter) { const n = [...letter].length; TK.rr(x - w * 0.36, top + u * 0.33, w * 0.72, u * 0.66, u * 0.16); ctx.fillStyle = '#fffaf0'; ctx.fill(); HG.drawWord(ctx, letter, x, top + u * 0.68, Math.min(u * 0.56, w * 0.64 / n), { color: '#2b3550', hi: HG.hi(letter) }); }
        wheel(x - w * 0.28); wheel(x + w * 0.28);
      };
      let x = hx - u * 1.65; const ej = jig(0); S.head = { x: x + u * 0.62, y: y - u * 2.35 };
      drawPuffs(); obj('o_flag', x - u * 1.3, y - u * 1.8 + ej, u * 0.9);
      pic('기차', x, y + u * 0.28 + ej, u * 2.45);
      x -= u * 1.65 + gap + u * 1.45; car(x, u * 2.9, '#ffc93c', 1, '', yy => { actor(T0(), x - u * 0.66, yy + u * 0.12, u * 2.05); actor(T1(), x + u * 0.66, yy + u * 0.12, u * 2.05); });
      TK.star(x, y - u * 0.72 + jig(1), u * 0.34, '#fff', 0); x -= u * 1.45;
      ps.forEach((a, i) => { x -= gap + cw / 2; const cx = x; car(cx, cw, `rgb(${TK.COLS[(i * 2) % 7].join(',')})`, i + 2, S.letters[i] || a.w, yy => actor(a, cx, yy, u * 1.5)); x -= cw / 2; });
    },
    tap() { this.toot(); S.cast.forEach((a, i) => { a.wait = i * 0.08; }); for (let i = 0; i < 6; i++) if (S.head) puff(S.head.x, S.head.y, u * rand(0.3, 0.5)); },
  },
  balloon: {
    start() { sfx.whoosh(); S.next = 0; }, bg: 'bg_sky', ay: 0,
    clouds(sp, y, s, a, n) { const g = u * n; for (let k = Math.floor(S.t * u * sp / g) - 1; k * g - S.t * u * sp < W + g; k++) { const r = Math.abs(Math.sin(k * 12.9) * 43758.5) % 1; obj('o_cloud', k * g - S.t * u * sp + r * u, y + r * u * 1.4 + Math.sin(S.t + k) * u * 0.1, u * s * (0.8 + r * 0.5), 0, a); } },
    update(dt) { S.next -= dt; if (S.next <= 0) { S.next = 0.3; if (S.bub.length < 14) S.bub.push({ x: rand(0, W), y: Hh + u, r: rand(0.18, 0.5) * u, v: rand(1.4, 2.6) * u, p: rand(0, 6) }); } S.bub.forEach(b => { b.y -= b.v * dt; b.x += Math.sin(S.t * 2 + b.p) * u * dt * 0.6; }); S.bub = S.bub.filter(b => b.y > -b.r); },
    draw() {
      const t = S.t, rise = 1 - glide(t, 0.1, 1.9), up = Math.pow(clamp((t - DUR + 1) / 1, 0, 1), 2), dy = rise * Hh * 0.8 - up * Hh * 1.1, R = u * (port ? 1.75 : 1.95);
      ctx.fillStyle = TK.grad(0, Hh, 'rgba(90,170,245,.35)', 'rgba(255,214,190,.55)'); ctx.fillRect(0, 0, W, Hh);
      { const r0 = Math.min(W * 0.62, Hh * 0.86), k = glide(t, 0.8, 2.4); if (k > 0) TK.COLS.forEach((c, i) => { ctx.beginPath(); ctx.arc(W / 2, Hh * 0.98, r0 - i * u * 0.24, Math.PI, Math.PI + Math.PI * k); ctx.lineWidth = u * 0.25; ctx.strokeStyle = TK.rgba(c, 0.5); ctx.stroke(); }); }
      this.clouds(0.5, Hh * 0.3, 1, 0.8, 4.2); pic('케찰코아틀루스', ((t * u * 2.1) % (W + u * 6)) - u * 3, Hh * 0.2 + Math.sin(t * 2) * u * 0.3, u * 1.7, Math.sin(t * 3) * 0.07); pic('프테라노돈', ((t * u * 1.6 + W * 0.5) % (W + u * 6)) - u * 3, Hh * 0.13 + Math.sin(t * 2.4) * u * 0.3, u * 1.3, Math.sin(t * 3.3) * 0.07);
      S.bub.forEach(b => bubble(b.x, b.y, b.r));
      const word = S.o.word || '', ls = [...word], fs = Math.min(u * 1.75, W * 0.84 / Math.max(2, ls.length) / 1.12);
      ls.forEach((ch, i) => { const x = W / 2 + (i - (ls.length - 1) / 2) * fs * 1.12, y = Hh * (port ? 0.3 : 0.27) + Math.sin(t * 2 + i * 0.8) * u * 0.18 + dy * (1 + i * 0.08); bubble(x, y, fs * 0.6); HG.drawWord(ctx, ch, x, y + fs * 0.03, fs * 0.72, { color: TK.rgba(TK.COLS[(i * 2) % 7], 1), outline: 'rgba(255,255,255,.95)' }); });
      const ps = pals(), xs = port ? [0.26, 0.74] : [0.27, 0.73], y = Hh * (port ? 0.62 : 0.66);
      [T0(), T1()].forEach((a, i) => { const x = W * xs[i], yy = y + Math.sin(t * 1.7 + i * 1.4) * u * 0.3 + dy, r = Math.sin(t * 1.3 + i) * 0.1; actor(a, x, yy + R * 0.72, R * 1.5, r); bubble(x, yy, R * (a.hop >= 0 ? 1.06 : 1)); });
      ps.forEach((a, i) => { const x = W * 0.5 + (i - (ps.length - 1) / 2) * u * 2.2, yy = y + (port ? u * 2.2 : u * 0.5) + Math.sin(t * 1.9 + i) * u * 0.25 + dy; actor(a, x, yy + u * 0.72, u * 1.45, Math.sin(t * 1.6 + i) * 0.1); bubble(x, yy, u * 1.12); });
      this.clouds(2.2, Hh * 0.97, 1.7, 1, 2.6); this.clouds(3.6, Hh * 1.12, 2.4, 1, 3.4);
    },
    tap(x, y) { sfx.pop(); TK.ring(x, y, u * 0.5, [255, 255, 255], 160); TK.drops(x, y, [210, 235, 255], 10, 1); for (let i = 0; i < 4 && S.bub.length < 22; i++) S.bub.push({ x: x + rand(-1, 1) * u, y: y + rand(0, 1) * u, r: rand(0.2, 0.5) * u, v: rand(1.4, 3) * u, p: rand(0, 6) }); },
  },
  night: {
    start() { sfx.sparkle(); S.next = 0.4; if (window.LIFE) LIFE.meteors(); }, bg: 'bg_stars', ay: 0,
    update(dt) { S.next -= dt; if (S.next <= 0 && S.ship) { S.next = 0.07; const c = TK.pick(TK.COLS); S.bub.push({ x: S.ship.x - u * 2.4, y: S.ship.y + rand(-0.7, 0.7) * u, r: rand(0.1, 0.24) * u, c, v: 0, p: 1 }); if (S.bub.length > 60) S.bub.shift(); } S.bub.forEach(b => { b.x -= u * 4 * dt; b.p -= dt * 0.55; }); S.bub = S.bub.filter(b => b.p > 0); if (Math.floor(S.t / 2.4) !== Math.floor((S.t - dt) / 2.4) && window.LIFE) LIFE.meteors(); },
    draw() {
      const t = S.t, io = inOut(t), x = W * 0.5 + io * (W * 0.5 + u * 5), y = Hh * 0.55 + Math.sin(t * 1.5) * u * 0.55, rot = Math.cos(t * 1.5) * -0.09, w = u * (port ? 5.6 : 6), h = w * 0.72; S.ship = { x, y };
      if (port) { const mx = W * 0.8, my = Hh * 0.2, r = u * 1.15; if (window.LIFE) ctx.drawImage(LIFE.glow('255,240,190'), mx - r * 3, my - r * 3, r * 6, r * 6); ell(mx, my, r, r); ctx.fillStyle = '#fff1b8'; ctx.fill(); ell(mx - r * 0.3, my - r * 0.2, r * 0.2, r * 0.18); ctx.fillStyle = 'rgba(226,196,120,.5)'; ctx.fill(); ell(mx + r * 0.35, my + r * 0.3, r * 0.26, r * 0.2); ctx.fill(); }
      { const g = u * 2.3; for (let k = Math.floor(t * u / g) - 1; k * g - t * u < W + g; k++) { const q = Math.abs(Math.sin(k * 7.7) * 999) % 1; obj('o_star', k * g - t * u, Hh * (0.12 + q * 0.75), u * (0.35 + q * 0.4), Math.sin(t + k) * 0.3, 0.55 + 0.4 * Math.sin(t * 3 + k)); } }
      S.bub.forEach(b => TK.star(b.x, b.y, b.r * (0.6 + b.p), TK.rgba(b.c, clamp(b.p, 0, 1)), t * 2 + b.y));
      const at = (fx, fy) => ({ x: x + fx * Math.cos(rot) - fy * Math.sin(rot), y: y + fx * Math.sin(rot) + fy * Math.cos(rot) });
      { let q = at(-w * 0.17, -h * 0.22); actor(T0(), q.x, q.y, w * 0.36, rot); q = at(w * 0.14, -h * 0.26); actor(T1(), q.x, q.y, w * 0.36, rot); }
      pic('고래', x, y + h * 0.5, h, rot + Math.sin(t * 3) * 0.03);
      const ps = pals(); ps.forEach((a, i) => { const s = i % 2 ? 1 : -1, px = W * 0.5 + s * u * (port ? 2.4 : 5.6) + io * W, py = Hh * (port ? 0.8 : 0.5) + s * u * 0.8 + Math.sin(t * 2 + i * 2) * u * 0.4; if (window.LIFE) ctx.drawImage(LIFE.glow('255,240,190'), px - u * 1.6, py - u * 2.3, u * 3.2, u * 3.2); actor(a, px, py, u * 1.7, Math.sin(t * 2 + i) * 0.12); });
      ctx.save(); ctx.globalAlpha = 0.8; SCN.balloon.clouds(2.4, Hh * 1.08, 2, 0.75, 3); ctx.restore();
    },
    tap(x, y) { TK.spark(x, y, TK.pick(TK.COLS), 16, 1.6); sfx.sparkle(); if (window.LIFE) LIFE.meteors(); },
  },
  parade: {
    start() { S.beatT = 0; S.beat = 0; }, bg: null, ay: 0.6,
    update(dt) { S.beatT -= dt; if (S.beatT <= 0) { S.beatT = 0.42; S.beat++; S.beat % 2 ? (tone(98, 0, 0.16, 'sine', 0.24, 60), noise(0.06, 300, 0.1)) : noise(0.07, 5200, 0.07); if (S.beat % 4 === 1) [523, 659, 784].forEach((f, i) => tone(f * (S.beat % 8 === 1 ? 1 : 1.122), i * 0.09, 0.2, 'triangle', 0.07)); } TK.confetti(dt * 1.4); },
    draw() {
      const t = S.t, y = Hh * (port ? 0.76 : 0.86), ps = pals(), gap = u * (port ? 2.6 : 2.7), L = gap * (ps.length + 2), head = TK.lerp(u, W + L * 0.92, clamp(t / DUR, 0, 1)), march = k => Math.abs(Math.sin(t * Math.PI / 0.42 / 1 + k * 0.5)) * u * 0.28;
      // 만국기
      for (let r = 0; r < 2; r++) { const y0 = Hh * (0.07 + r * 0.08), sag = u * 0.7, n = 9; ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); ctx.lineWidth = u * 0.04; ctx.strokeStyle = 'rgba(90,60,40,.7)'; ctx.stroke(); for (let i = 0; i < n; i++) { const p = (i + 0.5) / n, x = W * p, yy = y0 + sag * 4 * p * (1 - p), s = u * 0.34; ctx.save(); ctx.translate(x, yy); ctx.rotate(Math.sin(t * 3 + i + r) * 0.16); ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.lineTo(0, s * 1.7); ctx.closePath(); ctx.fillStyle = TK.rgba(TK.COLS[(i + r * 3) % 7], 1); ctx.fill(); ctx.restore(); } }
      const sh = (x, w) => { ell(x, y + u * 0.02, w, u * 0.12); ctx.fillStyle = 'rgba(50,34,20,.22)'; ctx.fill(); };
      T0().run = T1().run = true; let x = head; sh(x, u * 0.6); actor(T1(), x, y - march(0) * 0.4, u * 2.3); x -= gap * 0.8; sh(x, u * 0.6); actor(T0(), x, y - march(1) * 0.4, u * 2.3); x -= gap * 1.05;
      ps.forEach((a, i) => { const m = march(i + 2), big = u * 2.5; sh(x, u * 0.9 * (1 - m / u * 0.6)); actor(a, x, y - m, big, Math.sin(t * Math.PI / 0.42 + i) * 0.06); HG.drawTag(ctx, a.w, x, y + u * 0.42, u * 0.42, { hi: HG.hi(a.w) }); x -= gap; });
      for (let i = 0; i < 5; i++) { const p = (t * 0.22 + i / 5) % 1; obj('o_note', W * (0.1 + i * 0.2) + Math.sin(t * 2 + i) * u * 0.4, y - u * 2 - p * Hh * 0.45, u * 0.7, Math.sin(t * 3 + i) * 0.25, Math.sin(Math.PI * p)); }
    },
    tap() { S.cast.forEach((a, i) => { a.wait = i * 0.07; }); sfx.clap(); },
  },
};
const NEAR = ['o_flowers', 'o_bush', '토끼', 'o_flowers', 'o_hay', '해바라기', 'o_mushroom', 'o_flowers', '병아리'];
const TK_FAR = ['브라키오사우루스', '스테고사우루스', '티라노사우루스'];

// ---------- 진행 ----------
F.run = (kind, o, done) => {
  count++; if (!SCN[kind] || force === '0' || (force !== '1' && count % 2 === 0)) { done(); return false; }
  W = TK.W; const uniq = [...new Set((o.friends || []).filter(w => w && HG.hasPic(w)))].slice(0, 5), seaPool = HG.WHALES.filter(HG.hasPic);
  S = { kind, o, done, t: 0, st: 'open', leaps: [], puffs: [], bub: [], letters: o.letters || [], sea: TK.shuffle(seaPool.filter(w => !uniq.includes(w))).slice(0, 4), cast: [{ w: 'tino', twin: true, hop: -1 }, { w: 'coco', twin: true, hop: -1 }].concat(uniq.map(w => ({ w, hop: -1 }))) };
  S.sea.concat(uniq, TK_FAR, NEAR.filter(n => n[0] !== 'o'), ['기차', '나무', '고래', '케찰코아틀루스', '프테라노돈']).forEach(w => HG.picImg(w)); ['o_cloud', 'o_tub', 'o_foam', 'o_boat_hull', 'o_boat_sail', 'o_star', 'o_flag', 'o_note', 'o_flowers', 'o_bush', 'o_hay', 'o_mushroom'].forEach(n => HG.lazyImg(n));
  F.on = true; F.kind = kind; F.full = false; TK.clearParts(); sfx.whoosh(); if (window.TKMusic && TKMusic.party) TKMusic.party(DUR); size(); SCN[kind].start(); return true;
};
function size() { W = TK.W; Hh = TK.H; port = W < Hh; u = port ? Math.min(W / 8.4, Hh / 14) : Math.min(Hh / 9.6, W / 15); }
F.update = dt => {
  if (!F.on) return; size(); S.t += dt; const c = SCN[S.kind];
  if (S.st === 'open' && S.t >= OPEN) { S.st = 'show'; F.full = true; }
  if (S.st === 'show' && S.t >= DUR) { S.st = 'close'; F.full = false; TK.clearParts(); S.done(); sfx.whoosh(); }   // 닫히는 동안 새 판이 뒤에서 시작
  if (S.st === 'close' && S.t >= DUR + CLOSE) { F.on = false; F.kind = null; S = null; return; }
  S.cast.forEach(a => { if (a.wait != null) { a.wait -= dt; if (a.wait <= 0) { a.wait = null; a.hop = 0; } } if (a.hop >= 0) { a.hop += dt / 0.6; if (a.hop > 1) a.hop = -1; } });
  S.puffs.forEach(p => { p.t += dt / 1.3; p.x += p.vx * dt; p.y += p.vy * dt; }); S.puffs = S.puffs.filter(p => p.t < 1);
  if (S.st !== 'close') c.update(dt);
};
F.draw = () => {
  if (!F.on) return; const c = SCN[S.kind], k = S.st === 'open' ? S.t / OPEN : S.st === 'close' ? 1 - (S.t - DUR) / CLOSE : 1;
  ctx.save();
  if (k < 1) {   // 별 모양 구멍
    const e = clamp(k, 0, 1), R = Math.hypot(W, Hh) * 1.3 * (S.st === 'open' ? e * e : e * e * e); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + (1 - e), r = i % 2 ? R * 0.56 : R; ctx.lineTo(W / 2 + Math.cos(a) * r, Hh / 2 + Math.sin(a) * r); } ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = u * 0.7; ctx.strokeStyle = '#ffc93c'; ctx.stroke(); ctx.clip();
  }
  const bg = S.o.bg || c.bg; if (!HG.drawBg(ctx, bg, 0, 0, W, Hh, 0.5, c.ay)) { ctx.fillStyle = TK.grad(0, Hh, '#8fd4ff', '#e2f5ff'); ctx.fillRect(0, 0, W, Hh); }
  c.draw(); if (S.st !== 'close') TK.drawParts(); ctx.restore();
};
// 톡: 친구에 닿으면 폴짝 + 이름, 아니면 장면마다 다른 일. 처리했으면 true
F.down = p => {
  if (!F.on || S.st === 'close') return false;
  let best = null, bd = 1e9; S.cast.forEach(a => { if (a.h == null) return; const d = Math.hypot((p.x - a.x) * 1.1, p.y - (a.yb - a.h * 0.5)); if (d < a.h * 0.62 && d < bd) { bd = d; best = a; } });
  if (best) { best.hop = 0; sfx.boing(); TK.hearts(best.x, best.yb - best.h, 5); HG.read(best.twin ? (best.w === 'tino' ? '티노' : '코코') : best.w); }
  else { TK.spark(p.x, p.y, TK.pick(TK.COLS), 8, 0.8); SCN[S.kind].tap(p.x, p.y); }
  return true;
};
F.key = () => { if (!F.on || S.st === 'close') return false; SCN[S.kind].tap(W * rand(0.2, 0.8), Hh * 0.5); return true; };
})();
