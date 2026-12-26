// 그림그리기·색칠 놀이: 손바닥을 대도 그려지나, 그림이 남나, 흰색이 칠해지나, 원본이 보이나
const { chromium } = require('playwright'); const { serve } = require('./_kit'); const OUT = process.env.OUT || '';
(async () => {
  const B = await serve(), b = await chromium.launch(); let bad = 0; const ok = (n, v) => { console.log(v ? 'ok  ' : 'FAIL', n); if (!v) bad++; };
  for (const [n, w, h] of [['land', 1280, 800], ['tab', 893, 533], ['port', 800, 1280], ['ipad', 1024, 768], ['phone', 390, 844], ['phoneL', 844, 390]].filter(v => !process.env.VIEW || v[0] === process.env.VIEW)) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => ok(n + ' 오류 ' + e, false));
    const shot = async k => { if (OUT) await p.screenshot({ path: `${OUT}/${n}_${k}.png` }); };
    const inside = sel => p.evaluate(s => [...document.querySelectorAll(s)].every(e => { const r = e.getBoundingClientRect(); return r.width > 20 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }), sel);
    const apart = (a, sel) => p.evaluate(([a, s]) => { const r = document.querySelector(a).getBoundingClientRect(); return [...document.querySelectorAll(s)].every(e => { const q = e.getBoundingClientRect(); return q.left >= r.right - 1 || q.right <= r.left + 1 || q.top >= r.bottom - 1 || q.bottom <= r.top + 1; }); }, [a, sel]);
    await p.goto(B + 'draw/'); await p.waitForTimeout(500);
    ok(n + ' 그림: 도구가 화면 안', await inside('#toolbar button')); const bb = await p.locator('#board').boundingBox(), P = (x, y) => [bb.x + bb.width * x, bb.y + bb.height * y];
    const cdp = await c.newCDPSession(p), T = (type, L) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: L.map(([x, y], id) => ({ x, y, id })) });
    await T('touchStart', [P(.1, .9)]); await T('touchStart', [P(.1, .9), P(.3, .3)]); for (let k = 1; k <= 10; k++) await T('touchMove', [P(.1, .9), P(.3 + k * .03, .3)]); await T('touchEnd', []);
    ok(n + ' 그림: 손바닥을 대고도 그려짐', await p.evaluate(() => __draw.doc.strokes.some(s => s.pts.length > 14)));
    await p.click('[data-tool=stamp]'); await p.click('.stamp:nth-child(1)'); await p.touchscreen.tap(...P(.5, .6)); await p.waitForTimeout(550); await shot('stamp');
    const N = await p.evaluate(() => __draw.strokes()); await p.click('#live'); await p.waitForTimeout(700); ok(n + ' 그림: 살아나기', await p.evaluate(() => __draw.live)); await p.touchscreen.tap(...P(.5, .6)); await p.click('#live'); ok(n + ' 그림: 끝나면 그대로', await p.evaluate(() => !__draw.live) && N === await p.evaluate(() => __draw.strokes()));
    await p.click('[data-tool=eraser]'); await p.touchscreen.tap(...P(.5, .6)); ok(n + ' 그림: 지우개', await p.evaluate(() => __draw.strokes()) === N - 1); await p.click('#undo'); ok(n + ' 그림: 되돌리기', await p.evaluate(() => __draw.strokes()) === N);
    await p.click('[data-tool=pen]'); ok(n + ' 그림: 흰색·회색 있음', await p.evaluate(() => ['#FFFFFF', '#A9B4BE', '#8F9A4E', '#4A78A6'].every(c => document.querySelector(`.swatch[data-color="${c}"]`)))); await shot('pen');
    await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(700); ok(n + ' 그림: 나갔다 와도 남음', await p.evaluate(() => __draw.strokes()) === N);
    await p.click('#new'); await p.click('.paper:nth-child(1)'); await p.waitForTimeout(300); ok(n + ' 그림: 새 종이', await p.evaluate(() => __draw.strokes()) === 0); await p.click('#open'); await p.waitForSelector('.pic'); await p.click('.pic'); ok(n + ' 그림: 그림첩에서 다시 펴기', await p.evaluate(() => __draw.strokes()) === N);
    await p.click('#new'); await p.click('.sheet:nth-child(2)'); await p.waitForTimeout(500); await p.click('[data-tool=pen]'); await T('touchStart', [P(.4, .5)]); for (let k = 1; k <= 8; k++) await T('touchMove', [P(.4 + k * .02, .5)]); await T('touchEnd', []); await p.waitForTimeout(350); await shot('sheet');
    ok(n + ' 그림: 밑그림 위에 그리기', await p.evaluate(() => { const l = document.querySelector('#line'), r = l.getBoundingClientRect(), b = document.querySelector('#board').getBoundingClientRect(); return !l.hidden && l.naturalWidth === 1000 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && __draw.strokes() === 1; }));
    await p.click('#live'); await p.waitForTimeout(900); await shot('sheetlive'); ok(n + ' 그림: 밑그림도 춤', await p.evaluate(() => __draw.live && document.querySelector('#line').hidden)); await p.click('#live'); ok(n + ' 그림: 밑그림 돌아옴', await p.evaluate(() => !document.querySelector('#line').hidden));
    await p.click('#open'); await p.waitForTimeout(700); await shot('book'); await p.goto(B + 'coloring/'); await p.waitForTimeout(400); ok(n + ' 색칠: 밑그림 24장', await p.locator('.card').count() === 24);
    await p.click('.card:nth-child(1)'); await p.waitForTimeout(700); ok(n + ' 색칠: 원본이 보임', await p.evaluate(() => document.querySelector('#ref').naturalWidth === 480) && await inside('#ref')); ok(n + ' 색칠: 도구·색이 화면 안', await inside('#studio button')); ok(n + ' 색칠: 원본이 그림·색과 안 겹침', await apart('#ref', '#board, #studio button') && await apart('#board', '#studio button'));
    const size = await p.evaluate(() => [document.querySelector('#ref').offsetWidth, document.querySelector('#board').offsetWidth, document.querySelector('.swatch').offsetWidth]); console.log('    ', n, '원본·그림·색 크기', size.join(' '));
    // 원본에 있는 색이 팔레트에 있나: 원본의 선을 뺀 점마다 가장 가까운 팔레트 색과의 차이
    if (n === 'land') for (let k = 1; k <= 24; k++) {
      if (k > 1) { await p.click('#home'); await p.click(`.card:nth-child(${k})`); await p.waitForTimeout(350); }
      const r = await p.evaluate(async () => { const im = document.querySelector('#ref'); await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, 120, 120); const d = x.getImageData(0, 0, 120, 120).data;
        const lab = v => { const q = v.map(u => (u /= 255) > .04045 ? ((u + .055) / 1.055) ** 2.4 : u / 12.92), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, X = f((.4124 * q[0] + .3576 * q[1] + .1805 * q[2]) / .9505), Y = f(.2126 * q[0] + .7152 * q[1] + .0722 * q[2]), Z = f((.0193 * q[0] + .1192 * q[1] + .9505 * q[2]) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
        const P = [...document.querySelectorAll('.swatch')].map(b => lab(getComputedStyle(b).backgroundColor.match(/\d+/g).slice(0, 3).map(Number))); let all = 0, near = 0; for (let i = 0; i < d.length; i += 4) { if (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2] < 72) continue; const l = lab([d[i], d[i + 1], d[i + 2]]); all++; if (Math.min(...P.map(q => Math.hypot(q[0] - l[0], q[1] - l[1], q[2] - l[2]))) < 14) near++; } return [P.length, Math.round(near / all * 100), im.src.split('/').pop(), document.querySelectorAll('.swatch[aria-pressed=true]').length]; });
      ok(`색칠: ${r[2]} 원본 색 ${r[1]}% 가 팔레트에 있음`, r[0] === 16 && r[1] >= 92 && r[3] === 1);
    }
    if (n === 'land') { await p.click('#home'); await p.click('.card:nth-child(1)'); await p.waitForTimeout(400); await p.click('.swatch[style*="255, 216, 77"]'); }
    const q = await p.locator('#board').boundingBox(), px = () => p.evaluate(() => [...document.querySelector('#paint').getContext('2d').getImageData(500, 400, 1, 1).data].join()); const tap = () => p.touchscreen.tap(q.x + q.width * .5, q.y + q.height * .4);
    await tap(); const y = await px(); await p.click('.swatch:last-child'); await tap(); ok(n + ' 색칠: 흰색으로 덮기', y === '255,216,77,255' && await px() === '255,255,255,255'); await p.click('.swatch:nth-child(5)'); await tap(); await shot('color');
    await p.click('[data-tool=pen]'); await T('touchStart', [[q.x + 20, q.y + q.height - 20]]); await T('touchStart', [[q.x + 20, q.y + q.height - 20], [q.x + q.width * .45, q.y + q.height * .4]]); await p.click('.swatch:nth-child(1)', { trial: true }); await T('touchMove', [[q.x + 20, q.y + q.height - 20], [q.x + q.width * .55, q.y + q.height * .4]]); await T('touchEnd', []); ok(n + ' 색칠: 손바닥을 대고 크레용', await p.evaluate(() => { const d = document.querySelector('#paint').getContext('2d').getImageData(0, 0, 1000, 1000).data, c = (x, y) => d.slice((y * 1000 + x) * 4, (y * 1000 + x) * 4 + 3).join(); return c(470, 400) === c(530, 400); }) && await p.isEnabled('#undo'));
    await c.close();
  }
  await b.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
})();
