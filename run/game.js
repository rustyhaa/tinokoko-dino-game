// 티노코코 글자 달리기 — 탭 하나로 노는 달리기 (한글 놀이터, 예전 동시점프 러너 리뉴얼)
//  티노와 코코가 길을 달린다. 하늘에 글자 풍선이 차례로 떠 오고, 화면 왼쪽을 톡 하면 티노가, 오른쪽을 톡 하면 코코가 폴짝.
//  점프해서 풍선에 닿으면 퐁! 글자가 위쪽 단어 카드 제자리로 날아가며 "나." 하고 읽는다. 다 모이면 "나, 비. 나비!"
//  단어가 완성되면 그 그림 깃발이 길가에 꽂힌다. 단어 셋이면 결승선 잔치 → 다음 길(바닷가 → 숲 → 밤).
//  실패·점수 없음: 놓친 풍선은 다시 날아오고, 돌멩이에 부딪히면 "쿵" 하고 웃으며 계속 달린다.
(() => {
const { ctx, ell, rand, clamp, sfx } = TK;
const HG = window.H;   // 한글 모듈 (이 파일의 높이는 Hh)
const SCENES = ['bg_pk_beach', 'bg_pk_forest', 'bg_pk_night'];
let phase = 'play', phaseT = 0, rounds = 0, scene = 0, wordsDone = 0, scroll = 0, speed = 200;
let word = null, got = [], balloons = [], queue = [], rocks = [], flags = [], fly = [], finish = null, lastWord = '';
let boost = 1, dust = [], dustT = 0;   // boost: 단어가 완성되면 무지개를 달고 신나게 질주
let gy = 500, th = 120, U = 1, spawnT = 0, rockT = 3;
const twins = [{ kind: 'tino', x: 0, y: 0, vy: 0, air: false, bonk: 0, happy: 0, tr: [] }, { kind: 'coco', x: 0, y: 0, vy: 0, air: false, bonk: 0, happy: 0, tr: [] }];

function layout() {
  const W = TK.W, Hh = TK.H, port = W < Hh; U = TK.U;
  gy = Hh * (port ? 0.8 : 0.84); th = Math.min(Hh * (port ? 0.16 : 0.24), W * 0.2);
  speed = Math.min(W, Hh * 1.6) * 0.28;   // 화면 크기에 맞춘 차분한 속도
  twins[0].x = W * (port ? 0.2 : 0.16); twins[1].x = W * (port ? 0.42 : 0.3);
  twins.forEach(t => { if (!t.air) t.y = 0; });
}
const balloonY = () => gy - th * 1.35;   // 점프하면 닿는 높이
const jumpV = () => Math.sqrt(2 * 2400 * U * th * 1.05);
function newWord() {
  const stage = HG.cfg().stage, maxLen = stage <= 1 ? 2 : 3;
  const fav = HG.favWords().filter(w => [...w].length >= 2 && [...w].length <= maxLen && w !== lastWord && HG.hasPic(w) && HG.isEasy(w) && HG.isVoiced(w));
  const pool = HG.pick(12, { pic: true, voiced: true, exclude: [lastWord] }).filter(o => o.syl.length >= 2 && o.syl.length <= maxLen);
  const w = (fav.length && wordsDone % (HG.weekWords().length ? 4 : 2) === 0 ? HG.word(TK.pick(fav)) : pool[0]) || HG.word('나비');
  word = w; lastWord = w.w; got = w.syl.map(() => false); queue = w.syl.map((_, i) => i); spawnT = 0.8;
}
function spawnBalloon(si) {
  balloons.push({ si, x: TK.W + 60 * U, y: balloonY(), ph: rand(0, 6), c: TK.COLS[(si * 2 + wordsDone) % 7], pop: -1 });
}
function jump(t) {
  if (t.air || phase === 'scene') return;
  t.air = true; t.vy = jumpV(); sfx.boing();
}
function tapAt(x, y) {
  TK.audio();
  if (phase === 'party') { HG.read(word.w); return; }
  jump(x < TK.W / 2 ? twins[0] : twins[1]);
}
TK.input({ down(p) { tapAt(p.x, p.y); }, key(e) { jump(e && e.key === 'ArrowRight' ? twins[1] : twins[0]); } });

function collect(b) {
  b.pop = 0; sfx.pop(); TK.spark(b.x, b.y, b.c, 10, 0.8);
  if (!got[b.si] && !fly.some(f => f.si === b.si)) { fly.push({ si: b.si, x: b.x, y: b.y, fx: b.x, fy: b.y, t: 0 }); HG.saySyl(word.syl[b.si]); }
}
const slot = i => { const fs = cardFont(), gap = fs * 1.02; return { x: TK.W / 2 - (word.syl.length - 1) * gap / 2 + i * gap, y: TK.H * 0.12 }; };
const cardFont = () => Math.min(TK.W, TK.H) * 0.085;

function puff(x, n, k) { for (let i = 0; i < n && dust.length < 40; i++) dust.push({ x: x + rand(-0.1, 0.1) * th, y: gy + rand(-0.02, 0.04) * th, vx: rand(-0.5, 0.5) * th, vy: rand(0.1, 0.4) * th, r: th * rand(0.05, 0.09) * k, t: 0 }); }
function update(dt) {
  phaseT += dt;
  boost += ((phase === 'party' && phaseT < 2.6 ? 1.8 : 1) - boost) * Math.min(1, dt * 4);
  const run = phase === 'play' || phase === 'party' ? speed * boost : phase === 'finish' ? speed * 0.6 : 0;
  scroll += run * dt;
  // 친구들: 점프·착지, 부딪힘 흔들림
  twins.forEach(t => {
    if (t.air) { t.y += t.vy * dt; t.vy -= 2400 * U * dt; if (t.y <= 0) { t.y = 0; t.air = false; t.vy = 0; puff(t.x, 5, 1.3); } }
    t.tr.push({ s: scroll, y: t.y }); while (t.tr.length > 60 || (t.tr.length && scroll - t.tr[0].s > th * 3.2)) t.tr.shift();   // 무지개 꼬리 길
    t.bonk = Math.max(0, t.bonk - dt); t.happy = Math.max(0, t.happy - dt);
  });
  dustT -= dt; if (run > 0 && dustT <= 0) { dustT = 0.13 / boost; twins.forEach(t => { if (!t.air) puff(t.x - th * 0.14, 1, 0.7 * boost); }); }
  dust.forEach(d => { d.t += dt * 1.8; d.x -= (run * 0.7 - d.vx) * dt; d.y -= d.vy * dt; }); dust = dust.filter(d => d.t < 1);
  // 풍선: 차례로 날아옴, 놓치면 다시 줄 끝으로
  if (phase === 'play') {
    spawnT -= dt;
    if (spawnT <= 0 && queue.length && balloons.filter(b => b.pop < 0).length < 2) { spawnBalloon(queue.shift()); spawnT = 2.2; }
  }
  balloons.forEach(b => {
    b.x -= run * dt; b.y = balloonY() + Math.sin(TK.T * 2 + b.ph) * th * 0.08;
    if (b.pop >= 0) { b.pop += dt * 3; return; }
    twins.forEach(t => { const hy = gy - t.y - th * 0.85; if (t.y > th * 0.25 && Math.abs(b.x - t.x) < th * 0.45 && Math.abs(b.y - hy) < th * 0.6) collect(b); });
    if (b.x < -60 * U && !got[b.si]) { b.pop = 9; queue.push(b.si); }   // 놓친 글자는 다시
  });
  balloons = balloons.filter(b => b.pop < 1 && b.x > -80 * U);
  // 날아가는 글자 → 단어 카드
  fly.forEach(f => {
    f.t += dt / 0.6; const s = slot(f.si), e = TK.ease(f.t);
    f.x = TK.lerp(f.fx, s.x, e); f.y = TK.lerp(f.fy, s.y, e) - Math.sin(Math.PI * clamp(f.t, 0, 1)) * TK.H * 0.06;
    if (f.t >= 1) { got[f.si] = true; TK.spark(s.x, s.y, TK.pick(TK.COLS), 8, 0.6); TK.tone(TK.PENTA[(f.si * 2 + 3) % 10] * 2, 0, 0.3, 'sine', 0.14); }
  });
  fly = fly.filter(f => f.t < 1);
  // 돌멩이: 가끔. 부딪히면 쿵 하고 웃기만
  if (phase === 'play') { rockT -= dt; if (rockT <= 0) { const mush = Math.random() < 0.55; rocks.push({ x: TK.W + 40 * U, hit: false, mush, sq: 0, hits: [0, 0], r: th * (mush ? rand(0.26, 0.32) : rand(0.16, 0.22)) }); rockT = rand(3.5, 6); } }
  rocks.forEach(r => {
    r.x -= run * dt; r.sq = Math.max(0, r.sq - dt * 3);
    if (r.mush) {   // 버섯: 밟으면 하늘 높이 통! (친구마다 한 번씩)
      twins.forEach((t, i) => { if (!r.hits[i] && t.y < th * 0.3 && t.vy <= 0 && Math.abs(r.x - t.x) < th * 0.3) { r.hits[i] = 1; r.sq = 1; t.air = true; t.vy = jumpV() * 1.38; t.happy = 1; sfx.boing(); TK.tone(300, 0.03, 0.35, 'sine', 0.16, 900); TK.spark(r.x, gy - r.r * 1.4, TK.pick(TK.COLS), 12, 1.1); } });
      return;
    }
    twins.forEach(t => { if (!r.hit && !t.air && Math.abs(r.x - t.x) < th * 0.25) { r.hit = true; t.bonk = 0.5; t.air = true; t.vy = jumpV() * 0.45; TK.tone(140, 0, 0.18, 'sine', 0.25, 80); sfx.giggle(t.kind, 0.1); } });
  });
  rocks = rocks.filter(r => r.x > -60 * U);
  flags.forEach(f => f.x -= run * dt); flags = flags.filter(f => f.x > -200 * U);
  // 단어 완성
  if (phase === 'play' && word && got.length && got.every(Boolean)) {
    phase = 'party'; phaseT = 0; wordsDone++; sfx.fanfare(); setTimeout(() => { HG.read(word.w); TK.wordPop(word.w, TK.W / 2, TK.H * 0.34); }, 350);
    twins.forEach(t => t.happy = 2); flags.push({ x: TK.W + 80 * U, w: word.w });
  }
  if (phase === 'party') {
    TK.confetti(dt * 0.5);
    if (phaseT > 3.2) {
      if (wordsDone % 3 === 0) { phase = 'finish'; phaseT = 0; finish = { x: TK.W + 60 * U }; }
      else { phase = 'play'; phaseT = 0; newWord(); }
    }
  }
  if (phase === 'finish') {
    if (finish) finish.x -= speed * 0.6 * dt;
    if (finish && finish.x < twins[1].x && !finish.done) { finish.done = true; sfx.fanfare(); sfx.clap(); twins.forEach(t => { t.happy = 3; jump(t); }); }
    if (finish && finish.done) TK.confetti(dt);
    if (phaseT > 6.5) { phase = 'scene'; phaseT = 0; }
  }
  if (phase === 'scene' && phaseT > 0.8) { scene = (scene + 1) % SCENES.length; rounds++; finish = null; rocks = []; flags = []; dust = []; phase = 'play'; phaseT = 0; newWord(); TK.flash(); sfx.sparkle(); }
}

// 배경: 손그림 배경을 옆으로 흐르게 (번갈아 좌우 뒤집어 이어 붙여 이음매를 감춤)
function drawBg() {
  const W = TK.W, Hh = TK.H, f = HG.bgFit(SCENES[scene], 0, 0, W, Hh, 0, 1);
  if (!f) { ctx.fillStyle = TK.grad(0, Hh, '#8fd4ff', '#fbe7b4'); ctx.fillRect(0, 0, W, Hh); return; }
  f.dh = Hh; f.dy = 0; const dw = f.dh * f.im.naturalWidth / f.im.naturalHeight, off = (scroll * 0.5) % (dw * 2);   // 높이에 맞추고 옆으로 이어 붙임 (하늘이 잘리지 않게)
  for (let k = -1; k < Math.ceil(W / dw) + 2; k++) {
    const x = k * dw - off;
    ctx.save(); if (((k % 2) + 2) % 2) { ctx.translate(x + dw, f.dy); ctx.scale(-1, 1); ctx.drawImage(f.im, 0, 0, dw, f.dh); } else ctx.drawImage(f.im, x, f.dy, dw, f.dh); ctx.restore();
  }
  if (window.LIFE) LIFE.ambient(ctx, SCENES[scene], W, Hh);
  // 멀리 걷는 공룡 (한 마리씩 느릿느릿)
  { const list = ['브라키오사우루스', '스테고사우루스', '디플로도쿠스', '트리케라톱스'], gap = W * 1.5, s0 = scroll * 0.62 + W * 0.5, k0 = Math.floor(s0 / gap);
    for (let k = k0; k <= k0 + 1; k++) { const x = k * gap - s0 + W + Math.sin(TK.T * 0.25 + k) * th * 0.4; if (x < -th * 2 || x > W + th * 2) continue; ctx.save(); ctx.globalAlpha = 0.82; ctx.translate(x, gy - th * 0.62 - Math.abs(Math.sin(TK.T * 2.4)) * th * 0.03); ctx.rotate(Math.sin(TK.T * 2.4) * 0.02); HG.drawPic(ctx, list[((k % 4) + 4) % 4], th * 1.15); ctx.restore(); } }
  // 길가 풀밭과 소품 (길보다 조금 느리게 흘러 깊이가 생김)
  const L = LAND[scene], hill = scroll * 0.8;
  ctx.beginPath(); ctx.moveTo(0, Hh); for (let x = 0; x <= W + 24; x += 24) ctx.lineTo(x, gy - th * (0.2 + 0.05 * Math.sin((x + hill) / th * 1.1) + 0.03 * Math.sin((x + hill) / th * 2.7))); ctx.lineTo(W + 24, Hh); ctx.closePath(); ctx.fillStyle = L.hill; ctx.fill();
  { const gap = th * 1.5, k0 = Math.floor(hill / gap) - 1; for (let k = k0; k * gap - hill < W + gap; k++) { const q = hash(k), n = L.props[Math.floor(q * L.props.length)], x = k * gap - hill + hash(k + 91) * gap * 0.5; prop(n, x, gy - th * 0.1, th * (n === '나무' ? 1.5 : 0.42 + hash(k + 7) * 0.22)); } }
  // 달리는 길: 흙길 + 가장자리 + 흐르는 조약돌
  const y0 = gy - th * 0.1; ctx.fillStyle = TK.grad(y0, Hh, L.road[0], L.road[1]); ctx.fillRect(0, y0, W, Hh - y0);
  ctx.fillStyle = L.edge; ctx.fillRect(0, y0, W, Math.max(3, th * 0.035)); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(0, y0 + th * 0.035, W, Math.max(2, th * 0.025));
  { const gap = th * 0.34, k0 = Math.floor(scroll / gap) - 1; for (let k = k0; k * gap - scroll < W + gap; k++) { const q = hash(k + 33), y = gy + th * 0.1 + q * (Hh - gy - th * 0.14), z = 0.5 + q; ell(k * gap - scroll + hash(k + 5) * gap, y, th * 0.05 * z, th * 0.018 * z); ctx.fillStyle = k % 3 ? L.edge : 'rgba(255,255,255,.35)'; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; } }
  if (phase === 'scene') { ctx.fillStyle = `rgba(255,255,255,${Math.sin(Math.PI * clamp(phaseT / 0.8, 0, 1))})`; ctx.fillRect(0, 0, W, Hh); }
}
// 맨 앞 풀꽃: 가장 빨리 지나감
function drawFore() {
  const L = LAND[scene], gap = Math.max(TK.W * 0.55, th * 3), sc = scroll * 1.45, k0 = Math.floor(sc / gap) - 1;
  for (let k = k0; k * gap - sc < TK.W + gap; k++) prop(L.fore[((k % L.fore.length) + L.fore.length) % L.fore.length], k * gap - sc + hash(k + 3) * gap * 0.5, TK.H + th * 0.14, th * 0.5);
}
const hash = k => { const v = Math.sin(k * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function prop(n, x, y, h) { const im = n[0] === 'o' ? HG.lazyImg(n) : HG.picImg(n); if (!im || !im.naturalWidth) return; const w = h * im.naturalWidth / im.naturalHeight; if (x + w / 2 > 0 && x - w / 2 < TK.W) ctx.drawImage(im, x - w / 2, y - h, w, h); }
const LAND = [
  { hill: '#f3dfae', road: ['#f0d49a', '#d9ae6c'], edge: '#c9985a', props: ['o_bush', 'o_shell', 'o_castle', 'o_flowers', 'o_lifebuoy', 'o_bush'], fore: ['o_shell', 'o_flowers', 'o_bush'] },
  { hill: '#8fc26a', road: ['#dcb884', '#b98a57'], edge: '#96693f', props: ['나무', 'o_bush', 'o_flowers', 'o_stump', '나무', 'o_log', 'o_mossrock'], fore: ['o_flowers', 'o_bush', 'o_mushroom'] },
  { hill: '#33486f', road: ['#6d6f9c', '#474a78'], edge: '#30345e', props: ['o_bush', 'o_tent', 'o_flowers', 'o_hay', '나무'], fore: ['o_flowers', 'o_bush'] },
];
// 질주: 지나온 길에 무지개, 옆으로 흐르는 바람 줄
function drawRainbow() {
  const a = clamp((boost - 1.05) / 0.5, 0, 1); if (a <= 0) return; ctx.save(); ctx.lineJoin = 'round'; const lw = th * 0.065;
  twins.forEach(t => { if (t.tr.length < 3) return; for (let i = 0; i < 7; i++) { ctx.beginPath(); t.tr.forEach((q, j) => { const x = t.x - (scroll - q.s) - th * 0.05, y = gy - q.y - th * 0.68 + i * lw + Math.sin((q.s / th) * 3) * th * 0.03; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.strokeStyle = TK.rgba(TK.COLS[i], 0.8 * a); ctx.lineWidth = lw + 0.8; ctx.stroke(); } });
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * a})`; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, th * 0.018);
  for (let i = 0; i < 9; i++) { const w = TK.W * (0.08 + hash(i) * 0.12), sp = 2.2 + hash(i + 20), x = TK.W * 1.2 - ((scroll * sp + hash(i + 40) * 3000) % (TK.W * 1.4)), y = TK.H * (0.22 + hash(i + 60) * 0.5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke(); }
  ctx.restore();
}
const balloonCol = c => c[0] > 200 && c[1] > 190 ? 'y' : c[2] > 200 ? 'b' : c[1] > 190 ? 'g' : 'r';   // 색 → 손그림 풍선 4색
function drawBalloon(b) {
  const s = b.pop >= 0 ? 1 + b.pop * 0.6 : 1, a = b.pop >= 0 ? 1 - b.pop : 1, r = th * 0.36;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
  if (!HG.lazyImg('o_balloon_' + balloonCol(b.c))) { ctx.beginPath(); ctx.moveTo(b.x, b.y + r); ctx.quadraticCurveTo(b.x + Math.sin(TK.T * 3 + b.ph) * r * 0.3, b.y + r * 1.8, b.x, b.y + r * 2.5); ctx.strokeStyle = 'rgba(80,60,50,.6)'; ctx.lineWidth = 2; ctx.stroke(); }   // 줄
  const bim = HG.lazyImg('o_balloon_' + balloonCol(b.c));
  if (bim) { ctx.restore(); ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(TK.T * 2 + b.ph) * 0.06); ctx.scale(s, s); const hh = r * 3.15, ww = hh * bim.naturalWidth / bim.naturalHeight; ctx.drawImage(bim, -ww / 2, -r * 1.02, ww, hh); if (b.pop < 0 && word) HG.drawWord(ctx, word.syl[b.si], 0, r * 0.02, r * 0.95, { color: '#ffffff', outline: 'rgba(59,42,32,.55)' }); ctx.restore(); return; }   // 손그림 풍선 (줄 포함)
  ctx.translate(b.x, b.y); ctx.scale(s, s);
  TK.ink(Math.max(2, r * 0.06), () => { ell(0, 0, r * 0.9, r); ctx.fillStyle = TK.rgba(b.c, 1); ctx.fill(); });
  ctx.beginPath(); ctx.moveTo(-r * 0.12, r * 0.98); ctx.lineTo(r * 0.12, r * 0.98); ctx.lineTo(0, r * 1.15); ctx.closePath(); ctx.fillStyle = TK.rgba(b.c, 1); ctx.fill();
  ell(-r * 0.35, -r * 0.45, r * 0.16, r * 0.26, -0.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
  if (b.pop < 0 && word) HG.drawWord(ctx, word.syl[b.si], 0, r * 0.05, r * 0.95, { color: '#ffffff', outline: 'rgba(59,42,32,.55)' });
  ctx.restore();
}
function drawRock(r) {
  const im = HG.lazyImg(r.mush ? 'o_mushroom' : 'o_rock');
  if (im) { const h = r.r * (r.mush ? 2 : 1.7), w = h * im.naturalWidth / im.naturalHeight, q = r.sq ? Math.sin(r.sq * 9) * r.sq * 0.3 : 0; ell(r.x, gy + th * 0.01, w * 0.5, th * 0.04); ctx.fillStyle = 'rgba(70,45,20,.22)'; ctx.fill(); ctx.save(); ctx.translate(r.x, gy + th * 0.03); ctx.scale(1 + q, 1 - q); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return; }
  TK.ink(Math.max(2, r.r * 0.12), () => { ell(r.x, gy - r.r * 0.55, r.r * 1.2, r.r * 0.75); ctx.fillStyle = '#a7a39b'; ctx.fill(); });
  ell(r.x - r.r * 0.4, gy - r.r * 0.85, r.r * 0.35, r.r * 0.18, -0.3); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill();
}
function drawFlag(f) {
  const h = th * 1.4, x = f.x, y = gy - th * 0.02;
  { const fim = HG.lazyImg('o_flag'); if (fim) { const fh = h * 1.05, fw = fh * fim.naturalWidth / fim.naturalHeight; ctx.drawImage(fim, x - fw * 0.12, y - fh, fw, fh); } else TK.ink(2, () => { ctx.fillStyle = '#8a5a3a'; TK.rr(x - 3 * U, y - h, 6 * U, h, 3 * U); ctx.fill(); }); }
  ctx.save(); ctx.translate(x + th * 0.45, y - h * 0.55); HG.drawPic(ctx, f.w, th * 0.7); ctx.restore();
  HG.drawTag(ctx, f.w, x + th * 0.45, y - h * 0.4, th * 0.16);
}
function drawFinish() {
  if (!finish) return;
  const x = finish.x, h = th * 2.2;
  if (HG.drawObj(ctx, 'o_finish', x, gy + th * 0.05, h * 1.1, th * 2.8)) return;   // 손그림 결승선
  TK.ink(2, () => { for (const dx of [-th * 1.2, th * 1.2]) { ctx.fillStyle = '#ffffff'; TK.rr(x + dx - 5 * U, gy - h, 10 * U, h, 4 * U); ctx.fill(); } });
  for (let i = 0; i < 8; i++) { const cx = x - th * 1.2 + i * th * 0.3; ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5a5f'; ctx.fillRect(cx, gy - h, th * 0.3, th * 0.3); }
  ctx.strokeStyle = TK.INK; ctx.lineWidth = 2; ctx.strokeRect(x - th * 1.2, gy - h, th * 2.4, th * 0.3);
}
function draw() {
  const W = TK.W, Hh = TK.H;
  drawBg();
  flags.forEach(drawFlag); drawFinish(); rocks.forEach(drawRock);
  drawRainbow();
  dust.forEach(d => { ell(d.x, d.y, d.r * (1 + d.t * 1.6), d.r * (1 + d.t * 1.3)); ctx.fillStyle = `rgba(255,246,226,${0.6 * (1 - d.t)})`; ctx.fill(); });
  // 친구들 (그림자 → 몸)
  twins.forEach((t, i) => {
    ell(t.x, gy, th * 0.32 * (1 - t.y / (th * 2.5)), th * 0.06); ctx.fillStyle = 'rgba(70,45,20,.22)'; ctx.fill();
    const bob = t.air ? 0 : TK.bob(i * 1.3, th * 0.05, 9), wob = t.bonk > 0 ? Math.sin(t.bonk * 40) * 0.12 : 0;
    ctx.save(); ctx.translate(t.x, gy - t.y - bob); ctx.rotate(wob);
    TK.twin(t.kind, t.air ? 'jump' : t.happy > 0 ? 'happy' : 'idle', 0, 0, th, { face: 'right', run: !t.air && t.bonk <= 0 && phase !== 'scene' });
    ctx.restore();
  });
  if (phase === 'party' && word) {   // 이름을 읽은 친구가 옆에서 같이 달림
    const a = TK.ease(phaseT / 0.7), b = clamp((phaseT - 2.6) / 0.6, 0, 1), x = TK.lerp(W + th, W * (W < Hh ? 0.74 : 0.56), a) + b * b * W * 0.6, hop = Math.abs(Math.sin(TK.T * 7)) * th * 0.22;
    ell(x, gy, th * 0.4, th * 0.06); ctx.fillStyle = 'rgba(70,45,20,.2)'; ctx.fill(); ctx.save(); ctx.translate(x, gy - th * 0.02 - hop); ctx.rotate(Math.sin(TK.T * 7) * 0.08); HG.drawPic(ctx, word.w, th * 1.05); ctx.restore();
  }
  balloons.forEach(drawBalloon); drawFore();
  // 위쪽 단어 카드: 모은 글자만 진하게
  if (word) {
    const fs = cardFont(), cw = word.syl.length * fs * 1.02 + fs * 0.9, chh = fs * 1.45, cy = Hh * 0.12, hi = HG.hi(word.w);
    ctx.save(); ctx.shadowColor = 'rgba(80,60,30,.25)'; ctx.shadowBlur = fs * 0.3; ctx.shadowOffsetY = fs * 0.08; TK.rr(W / 2 - cw / 2, cy - chh / 2, cw, chh, chh / 2); ctx.fillStyle = 'rgba(255,253,245,.9)'; ctx.fill(); ctx.restore();
    TK.rr(W / 2 - cw / 2, cy - chh / 2, cw, chh, chh / 2); ctx.lineWidth = Math.max(2, fs * 0.05); ctx.strokeStyle = '#e9c88a'; ctx.stroke();
    word.syl.forEach((ch, i) => { const s = slot(i); HG.drawWord(ctx, ch, s.x, s.y, fs, got[i] ? { color: '#2b3550', hi: hi === 'all' || hi === i ? 'all' : -1 } : { color: 'rgba(43,53,80,.16)', outline: 'rgba(0,0,0,0)' }); });
  }
  fly.forEach(f => HG.drawWord(ctx, word.syl[f.si], f.x, f.y, cardFont(), { color: '#ff6b3d' }));
  TK.drawParts();
}

// 자동 확인·별 시범: 다가오는 풍선에 맞춰 그 아래 친구 쪽을 톡
function nextHit() {
  for (const b of balloons) { if (b.pop >= 0) continue; for (const t of twins) { const dx = b.x - t.x; if (!t.air && dx > 0 && dx < speed * 0.42) return t; } }
  return null;
}
window.__g = {
  get phase() { return phase; }, get rounds() { return rounds; }, get words() { return wordsDone; }, get word() { return word && word.w; }, get got() { return got.slice(); },
  actions() { if (phase !== 'play') return []; const t = nextHit(); if (!t) return []; return [{ type: 'tap', x: t === twins[0] ? TK.W * 0.15 : TK.W * 0.85, y: TK.H * 0.5, wait: 80 }]; },
};
window.__demo = () => {
  if (phase !== 'play') return null;
  const b = balloons.find(b => b.pop < 0 && b.x > TK.W * 0.4); if (!b) return null;
  return { kind: 'tap', x: TK.W * 0.25, y: TK.H * 0.55, say: '톡 하면 폴짝 뛰어요' };
};
if (window.TKMusic) TKMusic.play('beach');
TK.start({ resize: layout, init() { layout(); newWord(); }, update, draw });
})();
