// =====================================================================
// tk.js — 티노코코 미니게임 공통 엔진 (바닐라 JS, 외부 라이브러리 없음)
//  화면·루프 / 소리(WebAudio + 브라우저 음성) / 스프라이트 / 효과 / 여러 손가락 입력 /
//  소리 끄기 버튼 / 홈 화면 앱 등록 / 친구 그림.
//  모든 게임이 ../shared/tk.js 하나를 함께 쓴다. 집 버튼·별 시범·잘 시간·앱 등록은 frame.js 담당.
// =====================================================================
(function () {
'use strict';
const TK = window.TK = {};
const TAU = TK.TAU = Math.PI * 2;
TK.rand = (a, b) => a + Math.random() * (b - a);
TK.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
TK.lerp = (a, b, t) => a + (b - a) * t;
TK.ease = t => 1 - Math.pow(1 - TK.clamp(t, 0, 1), 3);
TK.back = t => { t = TK.clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
TK.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
TK.pick = a => a[(Math.random() * a.length) | 0];
TK.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
TK.COLS = [[255,90,95],[255,159,67],[255,214,50],[76,210,100],[58,167,255],[100,100,225],[176,92,240]];
TK.rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------- 캔버스 ----------
const cv = document.getElementById('c');
const ctx = TK.ctx = cv.getContext('2d');
TK.W = innerWidth; TK.H = innerHeight; TK.U = 1; TK.T = 0;
let game = null;
const Q = () => window.LIFE ? LIFE.q : 1;   // 화질 단계 (life.js 가 느린 기기에서 스스로 낮춤)
// 카메라: 중요한 순간에만 살짝 다가가거나(punch) 쿵 흔들림(shake). 입력 좌표에는 영향 없음
let punchV = 0, shakeV = 0;
const calm = () => !!(window.LIFE && LIFE.calm);
TK.punch = (k = 0.04) => { if (!calm()) punchV = Math.max(punchV, k); };
TK.shake = (k = 1) => { if (!calm()) shakeV = Math.min(1.4, Math.max(shakeV, k)); };
function camera(dt) {
  punchV *= Math.pow(0.02, dt); shakeV = Math.max(0, shakeV - dt * 2.6);
  if (punchV < 0.0008 && !shakeV) return;
  const a = shakeV * shakeV * 9 * TK.U, z = 1 + punchV + a * 2.4 / TK.W, x = Math.sin(TK.T * 61) * a, y = Math.cos(TK.T * 53) * a;   // 흔들려도 가장자리가 비지 않게 그만큼 확대
  ctx.translate(TK.W / 2 + x, TK.H / 2 + y); ctx.scale(z, z); ctx.translate(-TK.W / 2, -TK.H / 2);
}
function backing() {   // 캔버스 해상도만 (놀이 자리 TK.W·H 는 안 바뀜)
  const dpr = window.LIFE && LIFE.dpr ? LIFE.dpr() : Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(TK.W * dpr); cv.height = Math.round(TK.H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('tkq', () => { if (game) backing(); });
function resize() {
  TK.W = innerWidth; TK.H = innerHeight; backing();
  TK.U = Math.min(TK.W, TK.H) / 700;
  if (game && game.resize) game.resize();
}
addEventListener('resize', resize);
window.FIN = { on: false, run(kind, o, done) { done(); return false; }, update() {}, draw() {}, down: () => false, key: () => false };   // finale.js 가 없거나 못 읽었으면 절정 장면 없이 바로 다음 판
TK.start = g => {
  game = g; resize();
  if (g.init) g.init();
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!window.__paused) {   // 잘 시간·나가는 중에는 멈춤 (frame.js)
      TK.T += dt; TK.dt = dt;
      if (game.update) game.update(dt);
      if (window.FIN) FIN.update(dt);   // 절정 장면 (finale.js)
      updateParts(dt);
    }
    ctx.save(); camera(dt); const fin = window.FIN && FIN.on; if (game.draw && !(fin && FIN.full)) game.draw(); if (fin) FIN.draw(); else drawFest(); ctx.restore();
    if (window.LIFE) LIFE.front(ctx, TK.W, TK.H);
    drawTouch(dt);
    { const f = (TK.T - flashT) / 0.55; if (f >= 0 && f < 1) { ctx.fillStyle = `rgba(255,252,242,${(1 - f) * (1 - f) * 0.95})`; ctx.fillRect(0, 0, TK.W, TK.H); } }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

// ---------- 그리기 도우미 ----------
// 그림책 테두리 모드: TK.ink(굵기, () => { ...그리기... }) 안에서 칠한 모양마다 진한 갈색 테두리가 자동으로 붙음
//  (손그림 티노·코코와 화풍 맞추기). 반투명 칠(물·거품)은 테두리 없음. 선(stroke)은 아래에 굵은 갈색 선을 먼저 깔아 테를 두름
TK.INK = '#3b2a20';
let inkLW = 0;
const _fill = ctx.fill.bind(ctx), _stroke = ctx.stroke.bind(ctx);
const seeThrough = st => typeof st === 'string' && /rgba\([^)]*,\s*(0?\.\d+|0)\s*\)/.test(st) && !/,\s*(0?\.9\d*|1)\s*\)$/.test(st);
ctx.fill = function (...a) {
  _fill(...a);
  if (!inkLW || seeThrough(ctx.fillStyle)) return;
  const ss = ctx.strokeStyle, lw = ctx.lineWidth, lj = ctx.lineJoin;
  ctx.strokeStyle = TK.INK; ctx.lineWidth = inkLW; ctx.lineJoin = 'round';
  a.length && typeof a[0] === 'object' ? _stroke(a[0]) : _stroke();
  ctx.strokeStyle = ss; ctx.lineWidth = lw; ctx.lineJoin = lj;
};
ctx.stroke = function (...a) {
  if (inkLW && !seeThrough(ctx.strokeStyle)) { const ss = ctx.strokeStyle, lw = ctx.lineWidth; ctx.strokeStyle = TK.INK; ctx.lineWidth = lw + inkLW * 1.6; a.length ? _stroke(a[0]) : _stroke(); ctx.strokeStyle = ss; ctx.lineWidth = lw; }
  a.length ? _stroke(a[0]) : _stroke();
};
TK.ink = (lw, fn) => { const prev = inkLW; inkLW = Math.max(1.2, lw); try { fn(); } finally { inkLW = prev; } };
TK.ell = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(rx, 0.01), Math.max(ry, 0.01), rot, 0, TAU); };
TK.star = (x, y, r, col, rot = 0) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
};
TK.rr = (x, y, w, h, r) => {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};
TK.heart = (x, y, r, col) => {
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  ctx.fillStyle = col; ctx.fill();
};
TK.grad = (y0, y1, c0, c1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };

// ---------- 소리 ----------
let ac = null, master = null;
TK.muted = false;
TK.audio = () => {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ac = new C(); master = ac.createGain(); master.gain.value = TK.muted ? 0 : 0.6;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ac.destination); master.connect(comp);   // 여러 소리가 겹쳐도 찢어지지 않게
    try {   // 작은 공연장 같은 울림 (짧은 잔향을 코드로 만듦)
      const n = Math.floor(ac.sampleRate * 1.1), ir = ac.createBuffer(2, n, ac.sampleRate), rv = ac.createConvolver(), send = ac.createGain();
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
      rv.buffer = ir; send.gain.value = 0.2; master.connect(send); send.connect(rv); rv.connect(comp);
    } catch (e) {}
  }
  if (ac.state !== 'running' && ac.state !== 'closed') ac.resume();   // 아이폰 'interrupted'(전화·다른 앱 뒤) 포함
  return ac;
};
TK.audioState = () => ac ? ac.state : 'none';
TK.suspend = () => { if (ac && ac.state === 'running') ac.suspend(); };   // 화면이 가려질 때 (frame.js). 다음 톡에서 TK.audio()가 다시 켬
const tone = TK.tone = (f, delay = 0, dur = 0.3, type = 'sine', vol = 0.3, f2 = 0) => {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
};
let noiseBuf = null;
const noise = TK.noise = (dur = 0.1, f = 2000, vol = 0.2, delay = 0, f2 = 0, q = 1.2) => {
  if (!ac) return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + delay, s = ac.createBufferSource(); s.buffer = noiseBuf;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f, t);
  if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
};
TK.PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
TK.sfx = {
  pop: () => { noise(0.05, 2600, 0.22); tone(TK.pick(TK.PENTA.slice(3, 8)), 0, 0.3, 'sine', 0.22); },
  boing: () => { tone(260, 0, 0.35, 'sine', 0.26, 820); tone(520, 0.02, 0.2, 'triangle', 0.08, 1300); },
  ting: (f = 1046.5) => { tone(f, 0, 0.5, 'sine', 0.2); tone(f * 2, 0.02, 0.25, 'sine', 0.06); },
  soft: () => tone(TK.rand(900, 1300), 0, 0.22, 'sine', 0.06),
  down: () => tone(600, 0, 0.25, 'sine', 0.12, 250),
  whoosh: () => noise(0.35, 600, 0.12, 0, 2400),
  splash: () => noise(0.3, 1200, 0.14, 0, 400),
  rustle: () => noise(0.16, 1800, 0.12),
  squeak: () => tone(TK.rand(1300, 1700), 0, 0.07, 'sine', 0.05, TK.rand(1800, 2300)),
  clap: () => { noise(0.06, 3000, 0.35); noise(0.06, 3000, 0.3, 0.14); },
  horn: () => { tone(196, 0, 0.7, 'sawtooth', 0.08); tone(247, 0, 0.7, 'square', 0.04); tone(196, 0.8, 0.9, 'sawtooth', 0.08); },
  giggle: (kind, delay = 0) => { const b = kind === 'tino' ? 500 : 640; for (let i = 0; i < 4; i++) tone(b * (1.1 - i * 0.07), delay + i * 0.09, 0.08, 'triangle', 0.2, b * (1.3 - i * 0.07)); },
  fanfare: () => {   // 금관 화음 + 종소리 + 심벌, 그리고 화면 축하
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(f, i * 0.13, 0.45, 'triangle', 0.2); tone(f * 2, i * 0.13, 0.5, 'sine', 0.05); tone(f / 2, i * 0.13, 0.3, 'sine', 0.12); });
    [261.63, 329.63, 392].forEach(f => tone(f, 0.78, 1.1, 'sawtooth', 0.028)); noise(0.9, 7000, 0.07, 0.78, 3000, 0.6); tone(98, 0.78, 0.5, 'sine', 0.2, 62);
    TK.celebrate();
  },
  stomp: () => { tone(120, 0, 0.32, 'sine', 0.34, 46); noise(0.2, 240, 0.3, 0, 90); },
  roar: () => { tone(170, 0, 0.75, 'sawtooth', 0.09, 88); tone(128, 0.03, 0.8, 'square', 0.05, 66); noise(0.7, 420, 0.22, 0, 180, 0.8); },
  spout: () => { noise(0.8, 900, 0.18, 0, 3200, 0.7); tone(300, 0, 0.6, 'sine', 0.08, 700); },
  sparkle: () => { noise(0.4, 6000, 0.07); [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, i * 0.06, 0.3, 'sine', 0.11)); },
};
TK.say = text => {
  try {
    if (window.H && H.speak) { if (!TK.muted) H.speak(text, 1.0); return; }   // 공통 말하기 (기기별 무음 대비)
    const ss = window.speechSynthesis; if (!ss || TK.muted) return;
    ss.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 1.0; u.pitch = (window.H && H.PITCH) || 1.05;
    const v = ((window.H && H.koVoice && H.koVoice()) || speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang))); if (v) u.voice = v;
    ss.speak(u);
  } catch (e) {}
};

// ---------- 스프라이트: 디자인 에셋 라이브러리 승인 포즈 (art/library → shared/assets/<kind>_<pose>_v2.webp, 높이 512) ----------
// 쌍둥이는 같은 포즈를 같은 높이로 그려서 키가 맞는다. 그림은 처음 쓸 때 읽는다.
const SPR = {};
const sprImg = name => { let im = SPR[name]; if (!im) { im = SPR[name] = new Image(); im.decoding = 'async'; im.src = '../shared/assets/' + name + '.webp'; } return im; };
['tino_stand_v2', 'coco_stand_v2', 'tino_run_v2', 'coco_run_v2', 'tino_jump_v2', 'coco_jump_v2', 'tino_jumpwave_v2', 'coco_jumpwave_v2'].forEach(sprImg);   // 늘 쓰는 것은 미리
TK.sprite = (name, x, yb, h, o = {}) => {
  const im = sprImg(name); if (!im.complete || !im.naturalWidth) return 0;
  const w = h * im.naturalWidth / im.naturalHeight;
  ctx.save(); ctx.translate(x, yb); if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.sx || 1) * (o.flip || 1), o.sy || 1);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
  return w;
};
// 게임이 부르는 자세 이름 → 라이브러리 포즈
//  idle 달리기(run, face 로 방향) · jump · happy(점프하며 손 흔들기) · clap · cheer · point · wow(놀람) · thumb(엄지척)
//  sniff(호기심) · splash(신나서 춤) · sleep(양반다리)   ※ tino_laugh 는 머리가 빈 결함 파일이라 쓰지 않음
const POSE_LIB = { idle: 'run', jump: 'jump', happy: 'jumpwave', clap: 'clap', cheer: 'cheer', point: 'point', wow: 'surprise',
  thumb: 'thumbsup', sniff: 'curious', splash: 'dance', sleep: 'sitcross' };
// 그림마다 들어 올린 팔·앉은 키가 달라서, 머리 크기가 같아 보이도록 키를 살짝 보정
const POSE_K = { cheer: 1.06, jumpwave: 1.06, dance: 1.04, curious: 0.95, sitcross: 0.8, walkright: 1.1 };
const POSES = Object.keys(POSE_LIB);
TK.POSES = POSES;
// 축하 중: 만세·손뼉·춤·점프 손 흔들기를 돌아가며 (둘이 엇갈리게)
// 가만히 있을 때: 서서 숨쉬다가 가끔 손 흔들기·갸웃·엄지척 (둘이 엇갈리게)
const REST = ['stand', 'stand', 'wave', 'stand', 'curious', 'stand', 'stand', 'thumbsup'];
const mood = {};   // 친구별: 마지막 자세·바뀐 때·땅 높이
const PARTY = ['cheer', 'clap', 'dance', 'happy'];
TK.partyPose = i => PARTY[((TK.T * 0.8 | 0) + i * 2) % PARTY.length];
// run 그림은 원본이 왼쪽을 봄 → idle 에서 face:'right' 면 화면에서만 뒤집음.
// point 는 둘 다 오른쪽을 가리키는 그림 → 코코는 기본으로 뒤집어 가운데(티노 쪽)를 가리킴 (o.mirror 로 반대로)
//  o.run: 제자리 달리기(발 바꾸기) · o.shadow: 발밑 그림자를 엔진이 그림 (땅 높이는 스스로 기억)
TK.twin = (kind, pose, x, yb, h, o = {}) => {
  if (pose === 'idle' && window.__demoOn && !o.run) pose = 'point';   // 별 시범이 노는 법을 보여 주는 동안: 같이 가리키기
  const me = kind === 'tino' ? 0 : 1, T = TK.T;
  let lib = POSE_LIB[pose] || 'jumpwave';
  if (pose === 'idle') lib = o.run ? ((T * 7.5 + me * 0.5) % 1 < 0.5 ? 'run' : 'walkright') : REST[(T / 2.6 + me * 3.5 | 0) % REST.length];
  const right = (o.face || (me ? 'left' : 'right')) === 'right';
  let flip = 1;
  if (lib === 'run') flip = right ? -1 : 1;
  else if (lib === 'walkright') flip = right ? 1 : -1;
  else if (pose === 'point') flip = !!me !== !!o.mirror ? -1 : 1;
  else if (o.mirror) flip = -1;
  let sx = o.sx || 1, sy = o.sy || 1, rot = o.rot || 0;
  if (o.hop != null && o.hop >= 0) { const q = o.hop < 0.12 ? 1 - o.hop / 0.12 : o.hop > 0.85 ? (o.hop - 0.85) / 0.15 : 0, b = Math.sin(q * Math.PI / 2) * 0.1; sx *= 1 + b; sy *= 1 - b; }   // 뛰기 직전·착지 순간 살짝 찌그러짐 (o.hop: 0~1 진행)
  const m = mood[kind] || (mood[kind] = { lib, t: -9, g: yb });
  if (!o.run) {
    if (m.lib !== lib) { m.lib = lib; m.t = T; }
    const k = (T - m.t) / 0.32; if (k >= 0 && k < 1) { const b = Math.sin(k * Math.PI * 2) * 0.07 * (1 - k); sx *= 1 + b; sy *= 1 - b; }   // 자세가 바뀔 때 말랑하게 튕김
    const br = Math.sin(T * 2.3 + me * 1.7); sy *= 1 + br * 0.012; sx *= 1 - br * 0.008; rot += Math.sin(T * 1.15 + me * 2) * 0.012;   // 숨쉬기
  }
  if (o.shadow) { m.g = yb > m.g || yb < m.g - h * 0.6 ? yb : m.g + (yb - m.g) * 0.004; const up = TK.clamp((m.g - yb) / h, 0, 0.6), a = ctx.globalAlpha; ctx.globalAlpha = a * (1 - up); TK.ell(x, m.g - h * 0.012, h * 0.3 * (1 - up * 0.6), h * 0.045 * (1 - up * 0.6)); ctx.fillStyle = 'rgba(48,30,14,.26)'; ctx.fill(); ctx.globalAlpha = a; }
  const opt = Object.assign({}, o, { flip, sx, sy, rot }), w = TK.sprite(kind + '_' + lib + '_v2', x, yb, h * (POSE_K[lib] || 1), opt);
  if (w || lib === 'jumpwave') return w;
  return TK.sprite(kind + '_jumpwave_v2', x, yb, h * POSE_K.jumpwave, Object.assign(opt, { flip: 1 }));   // 아직 못 읽었으면 대신
};
TK.bob = (ph, amp, speed = 3.2) => Math.abs(Math.sin(TK.T * speed + ph)) * amp;
TK.hopY = (p, amp) => p >= 0 && p <= 1 ? Math.sin(Math.PI * p) * amp : 0;

// ---------- 효과 ----------
const parts = TK.parts = [];
const key3 = c => (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0);
const room = n => parts.length > 320 ? 0 : Q() < 1 ? Math.ceil(n / 2) : n;   // 느린 기기·너무 많을 때는 덜 뿌림
TK.spark = (x, y, c, n = 10, spd = 1) => { if (n >= 8) { parts.push({ t: 'flash', x, y, r: 74 * TK.U * (0.6 + spd * 0.4), life: 0.28, max: 0.28, c }); parts.push({ t: 'ring', x, y, r: 14 * TK.U, life: 0.45, max: 0.45, c: [255, 255, 255], grow: 230 * spd }); } n = room(n); for (let i = 0; i < n; i++) { const a = TK.rand(0, TAU), v = TK.rand(100, 260) * TK.U * spd; parts.push({ t: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * TK.U, r: TK.rand(7, 12) * TK.U, life: TK.rand(0.6, 1), max: 1, c, rot: TK.rand(0, TAU), vr: TK.rand(-6, 6), g: 300, drag: 1.8 }); } };
TK.hearts = (x, y, n = 6) => { for (let i = 0; i < n; i++) parts.push({ t: 'heart', x: x + TK.rand(-20, 20) * TK.U, y, vx: TK.rand(-40, 40) * TK.U, vy: -TK.rand(60, 130) * TK.U, r: TK.rand(9, 14) * TK.U, life: 1.1, max: 1.1, c: i % 2 ? [255, 120, 160] : [255, 170, 190], delay: i * 0.05 }); };
TK.ring = (x, y, r, c, grow = 120) => parts.push({ t: 'ring', x, y, r, life: 0.5, max: 0.5, c, grow });
TK.drops = (x, y, c, n = 8, spd = 1) => { for (let i = 0; i < n; i++) parts.push({ t: 'drop', x, y, vx: TK.rand(-80, 80) * TK.U * spd, vy: -TK.rand(120, 260) * TK.U * spd, r: TK.rand(3, 7) * TK.U, life: 0.8, max: 0.8, c, g: 700 }); };
TK.foam = (x, y, n = 3) => { for (let i = 0; i < n; i++) parts.push({ t: 'foam', x: x + TK.rand(-14, 14) * TK.U, y: y + TK.rand(-14, 14) * TK.U, vx: TK.rand(-20, 20) * TK.U, vy: -TK.rand(10, 50) * TK.U, r: TK.rand(5, 13) * TK.U, life: TK.rand(0.8, 1.6), max: 1.6, c: [255, 255, 255] }); };
const conf = (x, y, vx, vy, life) => parts.push({ t: 'conf', x, y, vx, vy, w: TK.rand(9, 16) * TK.U, rot: TK.rand(0, TAU), vr: TK.rand(-5, 5), f: TK.rand(0, TAU), k: Math.random() * 3 | 0, life, max: life, c: TK.pick(TK.COLS), drag: vy < 0 ? 1.5 : 0, g: vy < 0 ? 330 : 0 });
TK.confetti = dt => { if (parts.length < 260 && Math.random() < dt * 40) conf(TK.rand(0, TK.W), -10, TK.rand(-30, 30) * TK.U, TK.rand(70, 150) * TK.U, 3.5); };
// 한 판 완성: 양 아래에서 색종이 대포 + 가운데서 퍼지는 빛살 + 카메라 (sfx.fanfare 가 부름)
let festT = -9;
TK.celebrate = () => {
  festT = TK.T; TK.punch(0.05); if (window.TKMusic && TKMusic.party) TKMusic.party(3.2); const n = room(26), v = Math.hypot(TK.W * 0.5, TK.H) * 1.15;
  for (const sd of [0, 1]) for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (sd ? -1 : 1) * TK.rand(0.12, 0.62), q = v * TK.rand(0.7, 1.35); conf(sd ? TK.W + 10 : -10, TK.H * 0.95, Math.cos(a) * q, Math.sin(a) * q, TK.rand(2, 3.2)); }
};
function drawFest() {
  const k = (TK.T - festT) / 1.5; if (k < 0 || k >= 1 || Q() < 1) return;
  const R = Math.hypot(TK.W, TK.H) * 0.6; ctx.save(); ctx.translate(TK.W / 2, TK.H * 0.42); ctx.rotate(TK.T * 0.5); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,226,140,${0.11 * Math.sin(Math.PI * k)})`;
  ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.moveTo(0, 0); ctx.arc(0, 0, R * TK.ease(k * 2), a, a + 0.2); } _fill(); ctx.restore();
}
// 손끝 마법: 누르면 물결, 문지르면 별가루가 따라옴 (모든 놀이 공통)
const touch = [];
function drawTouch(dt) {
  if (!touch.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = touch.length - 1; i >= 0; i--) {
    const p = touch[i]; p.l -= dt * p.v; if (p.l <= 0) { touch.splice(i, 1); continue; }
    if (p.r) { ctx.globalAlpha = p.l * 0.8; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * TK.U * p.l + 1; TK.ell(p.x, p.y, (1 - p.l * p.l) * p.r, (1 - p.l * p.l) * p.r); _stroke(); }
    else if (window.LIFE) { const s = p.s * p.l; p.y += 26 * TK.U * dt; ctx.globalAlpha = p.l; ctx.drawImage(LIFE.glow('255,226,140'), p.x - s * 1.6, p.y - s * 1.6, s * 3.2, s * 3.2); ctx.drawImage(LIFE.twinkle(), p.x - s, p.y - s, s * 2, s * 2); }
  }
  ctx.restore();
}
const dustAt = (x, y) => { if (touch.length < 60 && Q() > 0) touch.push({ x: x + TK.rand(-9, 9) * TK.U, y: y + TK.rand(-9, 9) * TK.U, s: TK.rand(6, 13) * TK.U, l: 1, v: 1.9 }); };
TK.clearParts = () => { parts.length = 0; };
// 단어를 크게 띄우기 (완성 축하). 화면 폭에 맞춰 글자 크기를 정함
const WCOL = ['#ff5a4f', '#ff9420', '#18a874', '#2f8fe8', '#c653d8'];
TK.wordPop = (w, x, y, size) => { const n = [...w].length, fs = Math.min(size || Math.min(TK.W, TK.H) * 0.13, TK.W * 0.86 / (n * 1.02 * 1.15)); parts.push({ t: 'word', w, x: TK.clamp(x, TK.W * 0.1 + n * fs * 0.55, TK.W * 0.9 - n * fs * 0.55), y, vx: 0, vy: -26 * TK.U, size: fs, col: Math.random() * 5 | 0, life: 2.2, max: 2.2 }); };
// 판이 바뀔 때 부드럽게: 화면이 연하게 하얘졌다가 새 판이 스르륵 (그림 위 덧칠)
let flashT = -9;
TK.flash = () => { flashT = TK.T; };
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (p.delay > 0) { p.delay -= dt; continue; }
    p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
    if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; } }
    if (p.g) p.vy += p.g * TK.U * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.t === 'conf') { p.f += dt * 7; p.vx += Math.sin(TK.T * 3 + p.f) * 40 * TK.U * dt; }
    if (p.t === 'ring') p.r += p.grow * TK.U * dt;
  }
}
// 계절·생일 장식은 frame.js 가 모든 게임 위 덧그림 화면에 그림 (엔진 없는 단독 게임도 같이)
let HIM = null; const heartImg = () => { if (!HIM) { HIM = new Image(); HIM.src = '../shared/pics/o_heart.webp'; } return HIM.complete && HIM.naturalWidth ? HIM : null; };   // 손그림 하트
TK.drawParts = () => {
  parts.forEach(p => {
    if (p.delay > 0) return;
    const a = TK.clamp(p.life / p.max, 0, 1);
    if (p.t === 'spark' && window.LIFE) { const r = p.r * (0.7 + a * 0.6), k = key3(p.c); ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.8); ctx.translate(p.x, p.y); if (Q() > 1) ctx.drawImage(LIFE.glow(k), -r * 2, -r * 2, r * 4, r * 4); ctx.rotate(p.rot); ctx.drawImage(LIFE.star(k), -r * 1.15, -r * 1.15, r * 2.3, r * 2.3); ctx.restore(); }
    else if (p.t === 'spark') TK.star(p.x, p.y, p.r * (0.6 + a * 0.4), TK.rgba(p.c, Math.min(1, a * 1.5)), p.rot);
    else if (p.t === 'flash') { if (window.LIFE) { const r = p.r * (1.3 - a * 0.4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.8; ctx.drawImage(LIFE.glow(key3(p.c)), p.x - r, p.y - r, r * 2, r * 2); ctx.restore(); } }
    else if (p.t === 'heart') { const im = heartImg(); if (im) { ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.drawImage(im, p.x - p.r * 1.2, p.y - p.r * 1.1, p.r * 2.4, p.r * 2.2); ctx.restore(); } else TK.heart(p.x, p.y, p.r, TK.rgba(p.c, Math.min(1, a * 1.6))); }
    else if (p.t === 'ring') { TK.ell(p.x, p.y, p.r, p.r); ctx.strokeStyle = TK.rgba(p.c, a); ctx.lineWidth = 4 * a + 1; ctx.stroke(); }
    else if (p.t === 'drop') { TK.ell(p.x, p.y, p.r, p.r); ctx.fillStyle = TK.rgba(p.c, a); ctx.fill(); }
    else if (p.t === 'foam') { TK.ell(p.x, p.y, p.r, p.r); ctx.fillStyle = `rgba(255,255,255,${0.85 * a})`; ctx.fill(); ctx.strokeStyle = `rgba(190,220,255,${0.8 * a})`; ctx.lineWidth = 1.5; ctx.stroke(); }
    else if (p.t === 'word' && window.H) {   // 단어 완성: 글자가 하나씩 통통 튀어나와 물결치다가 둥실 떠오르며 사라짐
      const age = p.max - p.life, ch = [...p.w], fs = p.size * 1.12, gap = fs * 1.02; ctx.save(); ctx.globalAlpha = Math.min(1, a * 3.2);
      if (window.LIFE && Q() > 0) { const w = (ch.length * gap + fs) * 0.9, g = ctx.globalAlpha; ctx.globalAlpha = g * 0.75; ctx.drawImage(LIFE.glow('255,250,225'), p.x - w, p.y - fs * 1.3, w * 2, fs * 2.6); ctx.globalAlpha = g; }
      ch.forEach((c, i) => {
        const q = age - i * 0.11; if (q <= 0) return; const k = q < 0.4 ? TK.back(q / 0.4) : 1, y = p.y - Math.abs(Math.sin(q * 5.5)) * fs * 0.16 * Math.max(0, 1 - q * 0.8);
        ctx.save(); ctx.translate(p.x + (i - (ch.length - 1) / 2) * gap, y); ctx.rotate((1 - Math.min(1, q / 0.4)) * -0.5 + Math.sin(TK.T * 5 + i) * 0.04); ctx.scale(k, k);
        window.H.drawWord(ctx, c, 0, fs * 0.07, fs, { color: 'rgba(110,50,20,.35)', outline: 'rgba(110,50,20,.35)' }); window.H.drawWord(ctx, c, 0, 0, fs, { color: WCOL[(p.col + i) % WCOL.length], outline: '#fff' }); ctx.restore();
      });
      ctx.restore();
    }
    else if (p.t === 'conf') { const w = p.w, h = p.k === 2 ? w * 0.3 : w * 0.62, fl = Math.cos(p.f); ctx.save(); ctx.globalAlpha = Math.min(1, a * 3); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, fl || 0.01); ctx.fillStyle = fl > 0 ? TK.rgba(p.c, 1) : `rgb(${p.c.map(v => v * 0.72 | 0)})`; if (p.k === 1) { TK.ell(0, 0, w * 0.4, w * 0.4); _fill(); } else ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); }
  });
};

// ---------- 입력: 여러 손가락 · 마우스 · 아무 키 ----------
// 게임은 TK.input({ down(p), move(p), up(p), key() }) 로 받는다. p = { id, x, y, down(눌린 상태) }
const ptrs = TK.pointers = new Map();
let handlers = {};
TK.input = h => { handlers = h; };
const pk = e => e.pointerType + e.pointerId;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); TK.audio();
  if (window.__paused) return;
  const p = { id: pk(e), x: e.clientX, y: e.clientY, down: true, x0: e.clientX, y0: e.clientY, t0: TK.T };
  ptrs.set(p.id, p); touch.push({ x: p.x, y: p.y, r: 62 * TK.U, l: 1, v: 2.4 });
  if (window.FIN && FIN.down(p)) { p.fin = true; return; }   // 절정 장면이 받은 손가락은 놀이에 넘기지 않음
  if (handlers.down) handlers.down(p);
});
cv.addEventListener('pointermove', e => {
  let p = ptrs.get(pk(e));
  if (!p) { if (e.pointerType !== 'mouse') return; p = { id: pk(e), x: e.clientX, y: e.clientY, down: false }; }
  p.x = e.clientX; p.y = e.clientY;
  if (p.down) dustAt(p.x, p.y);
  if (p.fin) return;
  if (handlers.move) handlers.move(p);
});
const release = e => { const p = ptrs.get(pk(e)); if (!p) return; p.x = e.clientX; p.y = e.clientY; p.down = false; ptrs.delete(p.id); if (!p.fin && handlers.up) handlers.up(p); };
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', e => e.preventDefault());
let lastKey = -1;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || /^F\d/.test(e.key)) return;
  e.preventDefault(); TK.audio();
  if (window.__paused || TK.T - lastKey < 0.3) return; lastKey = TK.T;
  if (window.FIN && FIN.key()) return;
  if (handlers.key) handlers.key(e);
});

// ---------- 부모용 최소 UI: 소리 켜고 끄기 ----------
const st = document.createElement('style');
st.textContent = `#snd{position:fixed;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));width:64px;height:64px;
border-radius:50%;border:0;background:rgba(255,255,255,.85);padding:12px;opacity:.75;cursor:pointer;z-index:2;box-shadow:0 2px 8px rgba(0,0,0,.12)}
#snd svg{width:100%;height:100%;display:block}#snd .x{display:none}#snd.off .x{display:inline}#snd.off .w{display:none}`;
document.head.appendChild(st);
const snd = document.createElement('button');
snd.id = 'snd'; snd.setAttribute('aria-label', '소리 켜기/끄기');
snd.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#335" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#335"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="x" d="M16 9l5 6M21 9l-5 6"/></svg>';
document.body.appendChild(snd);
snd.addEventListener('pointerdown', e => e.stopPropagation());
snd.addEventListener('click', () => { TK.muted = !TK.muted; snd.classList.toggle('off', TK.muted); TK.audio(); if (master) master.gain.value = TK.muted ? 0 : 0.6; snd.blur(); });


// ---------- 친구들 (밑변 가운데가 원점, 키 h) ----------
TK.FRIENDS = ['crab', 'fish', 'starfish', 'jelly', 'bunny', 'frog', 'chick', 'butterfly', 'owl', 'skystar'];
TK.drawFriend = (kind, h) => {
  const s = h / 2, ell = TK.ell, star = TK.star, T = TK.T;
  const eyes = (dx, y, r = s * 0.12) => { for (const sd of [-1, 1]) { ell(sd * dx, y, r, r * 1.1); ctx.fillStyle = '#fff'; ctx.fill(); ell(sd * dx, y + r * 0.1, r * 0.55, r * 0.6); ctx.fillStyle = '#222'; ctx.fill(); } };
  const smile = (y, w) => { ctx.beginPath(); ctx.arc(0, y - w * 0.4, w, 0.2 * Math.PI, 0.8 * Math.PI); ctx.strokeStyle = '#4a2a2a'; ctx.lineWidth = s * 0.06; ctx.lineCap = 'round'; ctx.stroke(); };
  if (kind === 'crab') {
    ctx.strokeStyle = '#d9483b'; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * 0.5, -s * 0.9); ctx.lineTo(sd * s * 0.9, -s * 1.5); ctx.stroke(); ell(sd * s * 0.95, -s * 1.65, s * 0.3, s * 0.22, sd * 0.6); ctx.fillStyle = '#ef5a4c'; ctx.fill(); }
    ell(0, -s * 0.7, s * 0.85, s * 0.6); ctx.fillStyle = '#ef5a4c'; ctx.fill();
    eyes(s * 0.32, -s * 0.85); smile(-s * 0.45, s * 0.2);
  } else if (kind === 'fish') {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(-s * 0.45, -s * 0.05); ctx.lineTo(s * 0.45, -s * 0.05); ctx.closePath(); ctx.fillStyle = '#ff8c42'; ctx.fill();
    ell(0, -s * 1.0, s * 0.62, s * 0.8); ctx.fillStyle = '#ffa552'; ctx.fill();
    eyes(s * 0.25, -s * 1.15); smile(-s * 0.8, s * 0.15);
  } else if (kind === 'starfish' || kind === 'skystar') {
    if (kind === 'skystar') { ctx.shadowColor = 'rgba(255,240,150,.9)'; ctx.shadowBlur = 20; }
    star(0, -s * 1.0, s * 1.0, kind === 'skystar' ? '#ffe680' : '#ff8fb1', Math.sin(T * 3) * 0.1);
    ctx.shadowBlur = 0; eyes(s * 0.2, -s * 1.05, s * 0.09); smile(-s * 0.8, s * 0.12);
  } else if (kind === 'jelly') {
    ctx.strokeStyle = 'rgba(190,140,255,.9)'; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
    for (let k = -1.5; k <= 1.5; k++) { ctx.beginPath(); ctx.moveTo(k * s * 0.3, -s * 0.8); ctx.quadraticCurveTo(k * s * 0.3 + Math.sin(T * 6 + k) * s * 0.25, -s * 0.4, k * s * 0.3, 0); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -s * 0.8, s * 0.75, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = 'rgba(205,160,255,.95)'; ctx.fill();
    eyes(s * 0.25, -s * 1.15, s * 0.1); smile(-s * 0.95, s * 0.12);
  } else if (kind === 'bunny') {
    for (const sd of [-1, 1]) { ell(sd * s * 0.28, -s * 1.75, s * 0.18, s * 0.5, sd * 0.15); ctx.fillStyle = '#fff'; ctx.fill(); ell(sd * s * 0.28, -s * 1.75, s * 0.08, s * 0.35, sd * 0.15); ctx.fillStyle = '#ffc0cf'; ctx.fill(); }
    ell(0, -s * 0.9, s * 0.65, s * 0.6); ctx.fillStyle = '#fff'; ctx.fill();
    eyes(s * 0.25, -s * 1.0, s * 0.1); ell(0, -s * 0.8, s * 0.07, s * 0.05); ctx.fillStyle = '#ff8fa3'; ctx.fill(); smile(-s * 0.65, s * 0.12);
  } else if (kind === 'frog') {
    for (const sd of [-1, 1]) { ell(sd * s * 0.4, -s * 1.35, s * 0.28, s * 0.28); ctx.fillStyle = '#5fc46a'; ctx.fill(); }
    ell(0, -s * 0.75, s * 0.85, s * 0.6); ctx.fillStyle = '#5fc46a'; ctx.fill();
    eyes(s * 0.4, -s * 1.35, s * 0.15);
    ctx.beginPath(); ctx.arc(0, -s * 0.85, s * 0.45, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = '#2f7a3a'; ctx.lineWidth = s * 0.07; ctx.stroke();
  } else if (kind === 'chick') {
    ell(0, -s * 0.8, s * 0.7, s * 0.75); ctx.fillStyle = '#ffd84a'; ctx.fill();
    ell(-s * 0.6, -s * 0.75, s * 0.2, s * 0.32, 0.4); ctx.fill(); ell(s * 0.6, -s * 0.75, s * 0.2, s * 0.32, -0.4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.9); ctx.lineTo(s * 0.12, -s * 0.9); ctx.lineTo(0, -s * 0.72); ctx.closePath(); ctx.fillStyle = '#ff9a3c'; ctx.fill();
    eyes(s * 0.25, -s * 1.1, s * 0.1);
  } else if (kind === 'butterfly') {
    const f = 0.7 + 0.3 * Math.abs(Math.sin(T * 9));
    for (const sd of [-1, 1]) {
      ell(sd * s * 0.5 * f, -s * 1.25, s * 0.5 * f, s * 0.45); ctx.fillStyle = sd < 0 ? '#ff8fd0' : '#8fb8ff'; ctx.fill();
      ell(sd * s * 0.4 * f, -s * 0.65, s * 0.35 * f, s * 0.3); ctx.fill();
    }
    TK.rr(-s * 0.1, -s * 1.6, s * 0.2, s * 1.2, s * 0.1); ctx.fillStyle = '#5a3d2b'; ctx.fill();
    eyes(s * 0.06, -s * 1.55, s * 0.06);
  } else if (kind === 'owl') {
    ell(0, -s * 0.95, s * 0.75, s * 0.9); ctx.fillStyle = '#9c6b42'; ctx.fill();
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * s * 0.6, -s * 1.6); ctx.lineTo(sd * s * 0.35, -s * 1.95); ctx.lineTo(sd * s * 0.15, -s * 1.65); ctx.fillStyle = '#9c6b42'; ctx.fill(); }
    ell(0, -s * 0.7, s * 0.45, s * 0.5); ctx.fillStyle = '#e2c49a'; ctx.fill();
    for (const sd of [-1, 1]) { ell(sd * s * 0.28, -s * 1.25, s * 0.26, s * 0.26); ctx.fillStyle = '#fff'; ctx.fill(); ell(sd * s * 0.28, -s * 1.25, s * 0.13, s * 0.13); ctx.fillStyle = '#222'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 1.08); ctx.lineTo(s * 0.08, -s * 1.08); ctx.lineTo(0, -s * 0.92); ctx.closePath(); ctx.fillStyle = '#ffb347'; ctx.fill();
  }
};
})();
