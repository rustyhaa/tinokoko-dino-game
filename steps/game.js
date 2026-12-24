// 티노코코 공룡 발자국 길 — 탭 하나로 노는 한글 놀이 (한글 놀이터)
//  모래밭에 커다란 공룡 발자국이 바다까지 이어져 있고, 발자국마다 글자가 하나씩 찍혀 있다.
//  반짝이는 다음 발자국을 톡 하면 티노(또는 코코)가 그 칸으로 쿵! 뛰고 그 글자를 소리 내 읽는다.
//  톡할 때마다 뒤에 있는 친구가 앞 친구를 훌쩍 넘어 다음 칸으로 — 티노 쿵, 코코 쿵 번갈아(둘이 동등, 판마다 먼저 뛰는 친구 바뀜).
//  끝까지 가면 바다에서 고래가 솟아 물을 뿜고 "공, 룡. 공룡!" 하고 단어를 완성해 읽는다.
//  다른 발자국을 눌러도 살짝 흔들릴 뿐(실패 없음). 한참 멈추면 별 시범(frame.js)이 다음 발자국을 알려준다.
(() => {
const { ctx, ell, clamp, sfx } = TK;
let phase = 'play', phaseT = 0, rounds = 0, lastWord = '', word = null, prints = [], next = 0;
let breach = -1;
let start = { x: 0, y: 0 }, whale = { x: 0, y: 0, up: 0, kind: '고래' }, sea = {}, ps = 60, ps0 = 60, port = false, hz = 0.42;
const twins = [{ kind: 'tino' }, { kind: 'coco' }];
const clouds = Array.from({ length: 4 }, (_, i) => ({ x: Math.random(), y: 0.06 + Math.random() * 0.14, s: 0.7 + Math.random() * 0.6, v: 0.004 + i * 0.002 }));

function pickWord() {
  const fav = H.favWords().filter(w => w !== lastWord && [...w].length >= 2 && [...w].length <= 8 && H.isVoiced(w));
  // 좋아하는 것(공룡·고래)은 두 판에 한 번(이번 주 글자가 있으면 네 판에 한 번) 짧은 이름으로, 네 판에 한 번은 긴 이름 — 발자국도 길어짐
  const easy = fav.filter(H.isEasy), long = fav.filter(w => [...w].length > 3);
  if (long.length && rounds % 4 === 3) return H.word(TK.pick(long));
  if (easy.length && rounds % (H.weekWords().length ? 4 : 2) === 0) return H.word(TK.pick(easy));
  const c = H.pick(10, { pic: true, voiced: true, exclude: [lastWord] }).filter(o => o.syl.length >= 2 && o.syl.length <= 3);
  return c[0] || H.word('공룡');
}
// 발자국 자리: 출발 바위 → 바닷가까지 살짝 굽은 길
function place() {
  const W = TK.W, H2 = TK.H, n = word.syl.length;
  port = W < H2;
  hz = port ? 0.3 : 0.42;
  ps0 = port ? Math.min(W * 0.16, H2 * 0.075) : Math.min(W * 0.085, H2 * 0.15);
  ps = ps0 * Math.min(1, 3.6 / n);   // 가로: 발자국이 많으면(긴 이름) 작게 — 친구·고래 크기는 ps0 기준
  if (port) {   // 세로: 위에서 아래로 지그재그 내려가 아래쪽 바다로
    // 책 읽듯이: 한 줄에 3칸, 왼쪽→오른쪽, 다음 줄로
    const cols = Math.min(n, 3), rows = Math.ceil(n / 3);
    ps = ps0 * (cols === 3 ? 0.8 : 1);
    start = { x: W * 0.13, y: H2 * 0.45 }; sea = { x: 0, y: H2 * 0.82, w: W, h: H2 * 0.18 }; whale.x = W * 0.5; whale.y = H2 * 0.97;
    prints.forEach((p, i) => { const r = Math.floor(i / 3), c = i % 3, inRow = Math.min(3, n - r * 3);
      p.x = W * (inRow === 1 ? 0.5 : TK.lerp(0.3, 0.76, c / (inRow - 1 || 1)) + (inRow === 2 ? 0 : -0.04));
      p.y = rows === 1 ? H2 * 0.62 : TK.lerp(H2 * 0.55, H2 * 0.75, r / (rows - 1)); });
    return;
  }
  start = { x: W * 0.14, y: H2 * 0.76 }; sea = { x: W * 0.78, y: H2 * 0.5, w: W * 0.22, h: H2 * 0.5 }; whale.x = W * 0.89; whale.y = H2 * 0.9;
  const end = { x: W * 0.7, y: H2 * 0.66 };
  prints.forEach((p, i) => {
    const t = (i + 1) / n;
    p.x = TK.lerp(start.x, end.x, t);
    p.y = TK.lerp(start.y, end.y, t) + Math.sin(t * Math.PI * 1.5 + (rounds % 2) * Math.PI) * H2 * 0.07;
  });
}
function newRound() {
  word = pickWord(); lastWord = word.w;
  prints = word.syl.map(s => ({ s, lit: false, wig: -1, glow: 0 }));
  next = 0; whale.up = 0; whale.kind = H.WHALES.includes(word.w) ? word.w : '고래';   // 고래 이름이면 바다에서 그 고래가 솟음
  place();
  const lead = twins[rounds % 2], follow = twins[(rounds + 1) % 2];
  lead.at = -1; follow.at = -2;
  twins.forEach(t => { const p = pos(t.at); t.x = p.x; t.y = p.y; t.jump = -1; t.happy = 0; });
}
// 자리 번호 → 좌표 (-1: 출발 바위, -2: 바위 뒤)
function pos(i) {
  if (i >= 0) return prints[i];
  if (i === -1) return start;
  return port ? { x: start.x + ps0 * 0.4, y: start.y - ps0 * 1.1 } : { x: start.x - ps0 * 0.85, y: start.y - ps0 * 0.55 };
}
const busy = () => twins.some(t => t.jump >= 0);
const mover = () => twins[0].at < twins[1].at ? twins[0] : twins[1];   // 뒤에 있는 친구가 다음에 뜀
const th = () => ps0 * (port ? 1.6 : 1.9);
function hop(t, to) { const a = pos(t.at), b = pos(to); t.fx = a.x; t.fy = a.y; t.tx = b.x; t.ty = b.y; t.at = to; t.jump = 0; }

function step() {
  if (phase !== 'play' || next >= prints.length || busy()) return;
  hop(mover(), next++);
  sfx.boing();
}
function land(t) {   // 뛴 친구가 발자국에 닿음: 쿵 + 글자 소리
  const p = prints[t.at]; if (!p || p.lit) return;
  p.lit = true; p.glow = 1;
  sfx.stomp(); TK.shake(0.45);
  TK.drops(p.x, p.y, [200, 170, 120], 8, 0.6); TK.spark(p.x, p.y - ps * 0.3, [255, 240, 170], 6, 0.6);
  H.saySyl(p.s);
  if (t.at === prints.length - 1) { phase = 'shore'; phaseT = 0; }
}
function tapAt(x, y) {
  if (phase === 'play') {
    if (next < prints.length) { const p = prints[next]; if (TK.dist(x, y, p.x, p.y) < Math.max(ps * 1.1, 40)) { step(); return; } }
    for (const p of prints) if (TK.dist(x, y, p.x, p.y) < ps * 0.9) { if (p.lit) H.saySyl(p.s); else { p.wig = 0; sfx.soft(); } return; }
  }
  if ((phase === 'party' || phase === 'shore') && TK.dist(x, y, whale.x, whale.y - ps * 1.2) < ps * 2) { H.read(word.w); spout(); return; }
  const t = twins.find(t => Math.abs(x - t.x) < th() * 0.35 && y < t.y + ps * 0.3 && y > t.y - th());
  if (t) { t.happy = 0.6; sfx.giggle(t.kind); TK.hearts(t.x, t.y - th()); H.read(t.kind === 'tino' ? '티노' : '코코'); return; }
  TK.spark(x, y, [255, 255, 255], 4, 0.4); sfx.soft();
}
function spout() { const top = whaleTop(); for (let k = 0; k < 3; k++) TK.drops(top.x, top.y, [150, 210, 255], 10, 1.4); sfx.splash(); }
const whaleSize = () => ps0 * (port ? 2.0 : 2.2);
const whaleTop = () => ({ x: whale.x - whaleSize() * 0.05, y: whale.y - whaleSize() * 0.75 * TK.ease(whale.up) - ps * 0.1 });
TK.input({ down(p) { tapAt(p.x, p.y); }, key() { step(); } });

function update(dt) {
  phaseT += dt;
  clouds.forEach(c => { c.x += c.v * dt; if (c.x > 1.15) c.x = -0.15; });
  twins.forEach(t => {
    if (t.happy > 0) t.happy -= dt;
    if (t.jump >= 0) { t.jump += dt / 0.45; if (t.jump >= 1) { t.jump = -1; t.x = t.tx; t.y = t.ty; if (t.at >= 0) land(t); } else { t.x = TK.lerp(t.fx, t.tx, t.jump); t.y = TK.lerp(t.fy, t.ty, t.jump); } }
  });
  prints.forEach(p => { if (p.wig >= 0) { p.wig += dt / 0.4; if (p.wig > 1) p.wig = -1; } p.glow = Math.max(0, p.glow - dt * 1.5); });
  if (phase === 'shore') {
    whale.up = Math.min(1, whale.up + dt / 0.8);
    if (phaseT > 0.9) { phase = 'party'; phaseT = 0; breach = 0; spout(); sfx.spout(); sfx.fanfare(); setTimeout(() => { H.read(word.w); TK.wordPop(word.w, TK.W * (port ? 0.5 : 0.27), TK.H * (port ? 0.3 : 0.36))   /* 끝에 서 있는 아이들 얼굴을 덮지 않는 자리 */; }, 500); twins.forEach(t => t.happy = 1.2); }
  }
  if (breach >= 0) {   // 고래가 물 밖으로 크게 솟구쳤다가 첨벙
    breach += dt / 1.5; if (breach >= 1) { breach = -1; const q = { x: whale.x, y: whale.y }; for (let k = 0; k < 3; k++) TK.drops(q.x + (k - 1) * whaleSize() * 0.4, q.y, [190, 230, 255], 12, 1.7); sfx.splash(); sfx.stomp(); TK.shake(0.8); }
  }
  if (phase === 'party') {
    TK.confetti(dt * 0.6);
    if (Math.random() < dt * 3) { const top = whaleTop(); TK.drops(top.x, top.y, [150, 210, 255], 4, 1.2); }
    if (phaseT > 5) { phase = 'fade'; phaseT = 0; }
  }
  if (phase === 'fade') { whale.up = Math.max(0, 1 - phaseT / 0.8); if (phaseT > 0.9) { rounds++; phase = 'play'; phaseT = 0; newRound(); TK.flash(); sfx.sparkle(); } }
}

// 공룡 발자국: 둥근 뒤꿈치 + 콩 모양 발가락 셋. 오른쪽을 향함, 크기 s
const footCache = new Map();
function footPath(s) {
  const k = Math.round(s); if (footCache.has(k)) return footCache.get(k);
  const p = new Path2D();
  p.ellipse(-s * 0.16, 0, s * 0.5, s * 0.44, 0, 0, Math.PI * 2);   // 뒤꿈치
  [-0.62, 0, 0.62].forEach(a => {   // 둥근 콩 발가락 셋 (발톱 없음)
    const cx = Math.cos(a) * s * 0.78, cy = Math.sin(a) * s * 0.66;
    p.moveTo(cx + Math.cos(a) * s * 0.26, cy + Math.sin(a) * s * 0.26); p.ellipse(cx, cy, s * 0.26, s * 0.18, a, 0, Math.PI * 2);
  });
  footCache.set(k, p); return p;
}
// state: 'idle' 모래에 찍힌 자국 / 'next' 다음 차례(숨 쉬는 빛) / 'lit' 밟아서 금빛
function footprint(x, y, s, rot, state, glow = 0) {
  const p = footPath(s);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (state === 'lit') {
    ctx.shadowColor = `rgba(255,214,90,${0.6 + glow * 0.4})`; ctx.shadowBlur = s * (0.35 + glow * 0.5);
    const g = ctx.createRadialGradient(-s * 0.1, -s * 0.1, s * 0.1, 0, 0, s * 1.1); g.addColorStop(0, '#fff6cf'); g.addColorStop(0.6, '#ffd96b'); g.addColorStop(1, '#f0b23a');
    ctx.fillStyle = g; ctx.fill(p); ctx.shadowBlur = 0;
    ctx.save(); ctx.clip(p); ctx.translate(-s * 0.04, -s * 0.06); ctx.lineWidth = s * 0.12; ctx.strokeStyle = 'rgba(190,120,30,.35)'; ctx.stroke(p); ctx.restore();   // 안쪽 그늘만 (겹친 선 없이)
  } else {
    if (state === 'next') { const b = 0.5 + 0.5 * Math.sin(TK.T * 4); ctx.shadowColor = `rgba(255,250,225,${0.55 + 0.4 * b})`; ctx.shadowBlur = s * (0.3 + 0.45 * b); }
    // 밝은 아래 테두리(모래가 밀려 올라온 자리) → 움푹한 안쪽 → 위쪽 그늘
    ctx.save(); ctx.translate(s * 0.03, s * 0.05); ctx.lineWidth = s * 0.09; ctx.strokeStyle = 'rgba(255,248,228,.75)'; ctx.stroke(p); ctx.restore();
    const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, state === 'next' ? '#c99d5f' : '#b98d55'); g.addColorStop(1, state === 'next' ? '#dcb57a' : '#cfa76c');
    ctx.fillStyle = g; ctx.fill(p); ctx.shadowBlur = 0;
    ctx.save(); ctx.clip(p); ctx.translate(-s * 0.04, -s * 0.07); ctx.lineWidth = s * 0.16; ctx.strokeStyle = 'rgba(110,72,30,.35)'; ctx.stroke(p); ctx.restore();
  }
  ctx.restore();
}
// 사이 발자국: 큰 발자국 사이에 작은 자국을 좌우로 (걸어간 길)
function trail(ax, ay, bx, by, s) {
  const d = Math.hypot(bx - ax, by - ay), rot = Math.atan2(by - ay, bx - ax); if (d < s * 2.9) return;   // 촘촘하면 생략
  const n = Math.max(1, Math.round((d - s * 1.8) / (s * 1.4)));
  for (let k = 1; k <= n; k++) { const t = (s * 0.95 + (d - s * 1.9) * k / (n + 1)) / d, side = k % 2 ? 1 : -1; const x = TK.lerp(ax, bx, t) - Math.sin(rot) * side * s * 0.45, y = TK.lerp(ay, by, t) + Math.cos(rot) * side * s * 0.45; ctx.globalAlpha = 0.55; footprint(x, y, s * 0.38, rot, 'idle'); ctx.globalAlpha = 1; }
}
function draw() {
  const W = TK.W, H2 = TK.H, alive = phase === 'party' || phase === 'shore';
  // 손그림 배경: 가로는 그림 속 바다에서 고래가 솟고, 세로는 그림 위 아래쪽에 바다를 덧그림
  const art = H.drawBg(ctx, 'bg_steps', 0, 0, W, H2, port ? 0.35 : 0.5, 0.55);
  if (art && !port) { const q = art.pt(0.9, 0.47); whale.x = Math.min(q.x, W - whaleSize() * 0.72); whale.y = q.y; }
  if (!art) {
  ctx.fillStyle = TK.grad(0, H2 * hz, '#8fd4ff', '#d8f1ff'); ctx.fillRect(0, 0, W, H2);
  ell(W * 0.12, H2 * 0.12, Math.min(W, H2) * 0.06, Math.min(W, H2) * 0.06); ctx.fillStyle = '#ffe27a'; ctx.fill();
  clouds.forEach(c => { const x = c.x * W, y = c.y * H2, r = Math.min(W, H2) * 0.04 * c.s; ctx.fillStyle = 'rgba(255,255,255,.9)'; [[-1.2, 0.2, 0.8], [0, 0, 1.1], [1.2, 0.25, 0.75]].forEach(([dx, dy, k]) => { ell(x + dx * r, y + dy * r, r * k, r * k * 0.8); ctx.fill(); }); });
  // 먼 산과 야자수
  ctx.fillStyle = '#9cc98a'; ctx.beginPath(); const hy = H2 * hz, mh = H2 * (port ? 0.08 : 0.14); ctx.moveTo(0, hy); ctx.quadraticCurveTo(W * 0.2, hy - mh, W * 0.42, hy - mh * 0.15); ctx.quadraticCurveTo(W * 0.62, hy - mh * 0.8, W * 0.85, hy); ctx.lineTo(W, hy - mh * 0.1); ctx.lineTo(W, hy + 10); ctx.lineTo(0, hy + 10); ctx.fill();
  // 모래밭
  ctx.fillStyle = TK.grad(H2 * hz, H2, '#f6dfa4', '#eac983'); ctx.fillRect(0, H2 * hz, W, H2);
  }
  if (!art || port) {
  // 바다
  ctx.fillStyle = TK.grad(sea.y, sea.y + sea.h, '#5cc4f0', '#2f8fd0');
  ctx.beginPath();
  if (port) { ctx.moveTo(0, sea.y); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, sea.y + Math.sin(x * 0.03 + TK.T * 2) * 5); ctx.lineTo(W, H2); ctx.lineTo(0, H2); }
  else { ctx.moveTo(sea.x, H2); for (let y = H2; y >= sea.y; y -= 20) ctx.lineTo(sea.x + Math.sin(y * 0.03 + TK.T * 2) * 6 + (H2 - y) * 0.15, y); ctx.lineTo(W, sea.y); ctx.lineTo(W, H2); }
  ctx.fill();
  }
  // 출발 바위
  ell(start.x - ps * 0.1, start.y - ps * 0.2, ps * 0.85, ps * 0.32); ctx.fillStyle = '#b9a58a'; ctx.fill();
  ell(start.x - ps * 0.2, start.y - ps * 0.3, ps * 0.6, ps * 0.22); ctx.fillStyle = '#cdbb9f'; ctx.fill();
  // 고래 (바다에서 솟음)
  if (whale.up > 0) {
    const ws = whaleSize(), k = TK.ease(whale.up);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, whale.y); ctx.clip();
    const lp = breach >= 0 ? Math.sin(Math.PI * breach) : 0;
    ctx.translate(whale.x - lp * ws * 0.3, whale.y + ws * (1 - k) * 0.9 - lp * ws * 1.5); if (lp) ctx.rotate((breach - 0.5) * -1.1); H.drawPic(ctx, whale.kind, ws * (1 + lp * 0.35)); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(whale.x, whale.y, ws * 0.6, ws * 0.08); ctx.fill();
  }
  // 발자국
  prints.forEach((p, i) => {
    const isNext = i === next && phase === 'play', wig = p.wig >= 0 ? Math.sin(p.wig * Math.PI * 4) * 0.15 * (1 - p.wig) : 0;
    const a = port ? 0 : i > 0 ? Math.atan2(p.y - prints[i - 1].y, p.x - prints[i - 1].x) : Math.atan2(p.y - start.y, p.x - start.x);
    const prev = i > 0 ? prints[i - 1] : start; trail(prev.x, prev.y, p.x, p.y, ps);
    const sc = (isNext ? 1.06 + 0.04 * Math.sin(TK.T * 4) : 1) + p.glow * 0.15;
    footprint(p.x, p.y, ps * sc, a + wig, p.lit ? 'lit' : isNext ? 'next' : 'idle', p.glow);
  });
  // 친구들
  twins.forEach((t, i) => {
    const jumping = t.jump >= 0, y = t.y - (jumping ? Math.sin(Math.PI * t.jump) * ps * 1.4 : TK.bob(i * 1.5, ps * (alive ? 0.25 : 0.04), alive ? 6 : 3.2));
    TK.twin(t.kind, jumping ? 'jump' : alive ? TK.partyPose(t.kind === 'coco' ? 1 : 0) : t.happy > 0 ? 'thumb' : 'idle', t.x - ps * 0.15, y - ps * 0.3, th(), { face: 'right' });   // 발자국 뒤쪽에 서서 글자를 가리지 않음
  });
  const hiP = H.hi(word.w);   // 발자국 글자는 친구들 위에
  prints.forEach((p, i) => {
    if (p.lit) { ctx.shadowColor = 'rgba(255,230,120,.9)'; ctx.shadowBlur = 10 + p.glow * 20; }
    H.drawWord(ctx, p.s, p.x - ps * 0.12, p.y + ps * 0.04, ps * 0.6, { color: p.lit ? '#ffffff' : '#5a3a1a', outline: p.lit ? '#e8762b' : 'rgba(255,246,222,.9)', hiColor: '#ff6b3d', hi: hiP === 'all' || hiP === i ? 'all' : -1 });   // 뒤꿈치 위 글자
    ctx.shadowBlur = 0;
  });
  // 위쪽: 지금 만드는 단어 (찍은 글자만 진하게)
  const ty = H2 * (port ? 0.15 : 0.17), fs = Math.min(W, H2) * (alive ? 0.12 : 0.09) * Math.min(1, 4 / word.syl.length), hi = H.hi(word.w);
  const lit = prints.filter(p => p.lit).length;
  { const cw = word.syl.length * fs * 1.02 + fs * 0.9, chh = fs * 1.45;   // 단어 카드
    ctx.save(); ctx.shadowColor = 'rgba(80,60,30,.25)'; ctx.shadowBlur = fs * 0.3; ctx.shadowOffsetY = fs * 0.08; TK.rr(W / 2 - cw / 2, ty - chh / 2, cw, chh, chh / 2); ctx.fillStyle = 'rgba(255,253,245,.88)'; ctx.fill(); ctx.restore();
    TK.rr(W / 2 - cw / 2, ty - chh / 2, cw, chh, chh / 2); ctx.lineWidth = Math.max(2, fs * 0.05); ctx.strokeStyle = '#e9c88a'; ctx.stroke(); }
  [...word.w].forEach((ch, i) => {
    const gap = fs * 1.02, x = W / 2 - (word.syl.length - 1) * gap / 2 + i * gap;
    if (i < lit) H.drawWord(ctx, ch, x, ty, fs, { color: '#2b3550', hi: hi === 'all' || hi === i ? 'all' : -1 });
    else H.drawWord(ctx, ch, x, ty, fs, { color: 'rgba(43,53,80,.16)', outline: 'rgba(0,0,0,0)' });
  });
  if (alive || phase === 'fade') {   // 완성: 단어 그림
    const k = clamp(phaseT / 0.5, 0, 1) * (phase === 'fade' ? 1 - phaseT / 0.9 : 1), x = W / 2 + (word.syl.length / 2 + 0.6) * fs * 1.02 + fs * 0.6;
    if (phase !== 'shore' && word.w !== whale.kind) {   /* 고래는 바다에 이미 있으니 한 번만 */ ctx.save(); ctx.translate(Math.min(x, W - fs), ty + fs * 0.75); ctx.scale(TK.back(k), TK.back(k)); H.drawPic(ctx, word.w, fs * 1.5); ctx.restore(); }
  }
  TK.drawParts();
}

window.__g = {
  force(w) { word = H.word(w); lastWord = w; prints = word.syl.map(s => ({ s, lit: false, wig: -1, glow: 0 })); next = 0; whale.up = 0; whale.kind = H.WHALES.includes(w) ? w : '고래'; place(); const a = twins[rounds % 2], b = twins[(rounds + 1) % 2]; a.at = -1; b.at = -2; twins.forEach(t => { const p = pos(t.at); t.x = p.x; t.y = p.y; t.jump = -1; }); },   // 자동 확인용
  get phase() { return phase; }, get rounds() { return rounds; }, get word() { return word && word.w; }, get next() { return next; },
  actions() { if (phase !== 'play' || next >= prints.length || busy()) return []; const p = prints[next]; return [{ type: 'tap', x: p.x, y: p.y, wait: 650 }]; },
};
// 별 시범: 다음 발자국을 톡
window.__demo = () => {
  if (phase !== 'play' || next >= prints.length) return null;
  const p = prints[next]; return { kind: 'tap', x: p.x, y: p.y, say: '반짝이는 발자국을 톡!' };
};
if (window.TKMusic) TKMusic.play('beach');   // 잔잔한 배경음악 (music.js)
TK.start({ resize() { if (word) { place(); twins.forEach(t => { if (t.jump < 0) { const p = pos(t.at); t.x = p.x; t.y = p.y; } }); } }, init() { newRound(); }, update, draw });
})();
