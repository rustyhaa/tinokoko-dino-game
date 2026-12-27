/* 거북배와 티노·코코. 자세 그림을 자꾸 바꾸면 깜빡이므로 한 자세를 오래 쓰고, 바꿀 땐 통통 튀며 바꾼다. */
{
  const TILT = .15, W = 5.2;   // 원래 그림이 앞으로 숙여 있어 그만큼 세운다
  const B = V.boat = { x: 0, y: 0, z: 0, vy: 0, a: 0, sq: 0, sv: 0, air: false, wob: 0, open: 1, s: 1, tw: [mk('tino'), mk('coco')] };
  function mk(k) { return { k, pose: 'sitkick', base: 'sitkick', until: 0, pop: 1, hop: -1, next: 0 }; }
  V.pose = (i, p, dur = 2.4) => (i === 2 ? B.tw : [B.tw[i]]).forEach(t => { if (t.pose === p) { t.until = V.t + dur; return; } if (V.t - t.next < .5) return; t.next = V.t; t.pose = p; t.pop = 0; t.until = V.t + dur; });
  V.hop = i => (i === 2 ? B.tw : [B.tw[i]]).forEach(t => { if (t.hop < 0) t.hop = 0; });
  B.squash = v => { B.sv += v; };
  B.step = dt => { B.sv += (-B.sq * 170 - B.sv * 11) * dt; B.sq += B.sv * dt; B.tw.forEach(t => { t.pop = Math.min(1, t.pop + dt * 4.2); if (t.hop >= 0) { t.hop += dt * 2.1; if (t.hop >= 1) t.hop = -1; } if (V.t > t.until && t.pose !== t.base) { t.pose = t.base; t.pop = 0; t.next = V.t; } }); };
  // 배에 고정된 점(lx, ly)을 바다 좌표로
  B.at = (lx, ly) => { const s = B.s, c = Math.cos(B.a), n = Math.sin(B.a), y = ly * (1 + B.sq); return { x: B.x + (lx * c - y * n) * s, y: B.y + (lx * n + y * c) * s }; };
  B.draw = (o = {}) => { const s = B.s, bt = V.beat ? V.beat() : 0, bob = Math.abs(Math.sin(bt * Math.PI)) , z = B.z, lit = o.lit ?? .25; const put = (n, lx, ly, w, k, q = {}) => { const p = B.at(lx, ly); V.spr(n, p.x, p.y, z + k, w * s, Object.assign({}, q, { rot: (q.rot || 0) + B.a, lit, a: o.a })); };
    put('sail', -.42, 2.18, 2.5 * (o.sail ?? 1), .03, { ay: 0, sy: .92 * B.open * (1 + B.sq), def: [5, .09 + (o.wind || 0) * .1, V.t * 3.2, 0] });
    put('pennant', -.42, 4.62 * Math.max(.75, B.open) , 1.15, .02, { ax: 0, ay: .5, flip: false, def: [2, .32, V.t * 7, 0] });
    put('ship', 0, 0, W, .01, { ax: .5, ay: .2, rot: TILT, sy: 1 + B.sq, sx: 1 - B.sq * .5, sub: 1 });
    B.tw.forEach((t, i) => { const p = V.ss(0, 1, t.pop), pq = 1 + Math.sin(t.pop * Math.PI) * .16, h = t.hop >= 0 ? Math.sin(t.hop * Math.PI) * .9 : 0, sl = t.pose.startsWith('sit') || t.pose === 'sleep'; const im = V.imgs[t.k + '_' + t.pose] || V.imgs[t.k + '_sitkick']; if (!im) return; const hh = sl ? (t.pose === 'sleep' ? 1.65 : 1.82) : 2.02; const f = t.pose === 'sleep' ? 1 : 1 + bob * .035; put(im === V.imgs[t.k + '_' + t.pose] ? t.k + '_' + t.pose : t.k + '_sitkick', i ? .82 : -1.32, (i ? 1.72 : 1.7) + h, hh / im.r, -.01 - i * .002, { ay: .02, sy: f * pq * (1 + B.sq * .8), sx: (2 - f) * (2 - pq), rot: Math.sin(V.t * 1.3 + i * 2) * .025 - B.a * .35 }); }); };
}
