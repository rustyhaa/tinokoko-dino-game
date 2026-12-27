// 기준 화면(아이들 태블릿 실측 893×533 + A8 1280×800, CLAUDE.md): 놀이 전부를 열어 단추가 화면 밖으로 나가거나 옆으로 넘치지 않는지. OUT=폴더 를 주면 사진도 남긴다
const { chromium } = require('playwright'), { serve, games } = require('./_kit'), OUT = process.env.OUT || '';
(async () => {
  const B = await serve(), b = await chromium.launch(), jobs = []; let bad = 0;
  for (const g of ['games', ...games(), 'coloring', 'voyage']) for (const [w, h] of [[893, 533], [533, 893], [1280, 800]]) jobs.push([g, w, h]);
  await Promise.all([0, 1].map(async () => {
    let j; while ((j = jobs.shift())) {
      const [g, w, h] = j, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(); let err = ''; p.on('pageerror', e => { err = String(e); });
      try {
        await p.goto(`${B}${g}/`); await p.waitForTimeout(700); if (g === 'coloring') { await p.click('.card'); await p.waitForTimeout(500); }
        const out = await p.evaluate(tall => [...document.querySelectorAll('button,a')].filter(e => e.checkVisibility() && !e.closest('#tray')).map(e => [e.id || e.getAttribute('aria-label') || e.className, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.left < -1 || r.right > innerWidth + 1 || (!tall && (r.top < -1 || r.bottom > innerHeight + 1)))).map(x => x[0]).concat(document.documentElement.scrollWidth > innerWidth ? ['옆으로 넘침'] : []), g === 'games');   // 놀이터 첫 화면은 위아래로 넘겨 본다
        if (OUT) await p.screenshot({ path: `${OUT}/a8_${g}_${w}.png` }); if (out.length) err = out.join(', ');
      } catch (e) { err = String(e).slice(0, 200); }
      console.log(err ? 'FAIL' : 'ok  ', g, w + 'x' + h, err); if (err) bad++; await c.close();
    }
  }));
  // 실기기 고장 재현: 브라우저가 높이를 실제(533)보다 51 크게 알려 줄 때도 맨 아랫줄이 보이는 화면 안에
  const ok = (name, good, d) => { console.log(good ? 'ok  ' : 'FAIL', name, good ? '' : JSON.stringify(d || '')); if (!good) bad++; };
  // 느린 기기: 화질 단계가 내려가면 캔버스 해상도만 낮아지고 놀이 자리는 그대로. 꾸밈이 없는 날엔 덧그림판을 숨긴다
  for (const g of ['band', 'peekaboo', 'rainbow-bubbles']) {
    const c = await b.newContext({ viewport: { width: 893, height: 533 }, deviceScaleFactor: 1.5, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto(`${B}${g}/?date=2026-07-01`); await p.waitForTimeout(1200);
    const r = await p.evaluate(async () => { const cv = [...document.querySelectorAll('canvas')].find(c => c.id !== 'tkfx'), at = window.TK ? [TK.W, TK.H, TK.U].join() : '', box = () => [cv.offsetWidth, cv.offsetHeight].join(), a = [cv.width, box()]; LIFE.q = 0; dispatchEvent(new Event('tkq')); await new Promise(r => setTimeout(r, 300)); return { before: a[0], after: cv.width, same: a[1] === box() && at === (window.TK ? [TK.W, TK.H, TK.U].join() : '') }; });
    ok(`느린 기기 ${g}: 해상도만 낮아짐`, r.before === 1340 && r.after === 893 && r.same && !errs.length, { r, errs });
    if (g === 'band') ok('꾸밈 없는 날: 덧그림판 숨김', await p.waitForFunction(() => document.querySelector('#tkfx').style.display === 'none' && !window.__demoOn, null, { timeout: 12000 }).then(() => true).catch(() => false)); await c.close();
  }
  for (const g of ['draw', 'coloring']) {
    const c = await b.newContext({ viewport: { width: 893, height: 584 }, screen: { width: 893, height: 533 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(`${B}${g}/`); await p.waitForTimeout(500); if (g === 'coloring') { await p.click('.card'); await p.waitForTimeout(400); }
    const low = await p.evaluate(() => Math.round(Math.max(...[...document.querySelectorAll('button')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect().bottom)))); if (OUT) await p.screenshot({ path: `${OUT}/a8_tall_${g}.png` }); console.log(low <= 533 ? 'ok  ' : 'FAIL', g, '높이를 크게 알려 줘도 맨 아래 단추가', low, '/ 533'); if (low > 533) bad++; await c.close();
  }
  // 놀이 중 멈칫: 화면이 당겨지는 동안 배경을 다시 굽지 않고, 다음 배경은 미리 구워 둔다 (12-27: 칭찬 장면마다 매 장면 새로 구워 0.15초씩 멈췄다)
  for (const [g, name, ax, ay] of [['shapes', 'bg_sky', .5, .6], ['book', 'bg_sea', .5, .45]]) {
    const c = await b.newContext({ viewport: { width: 893, height: 533 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(`${B}${g}/?q=2`); await p.waitForFunction(() => LIFE.bakes >= 2, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500);
    const r = await p.evaluate(([name, ax, ay]) => { const n = LIFE.bakes, x = document.querySelector('canvas').getContext('2d'); for (let i = 0; i < 20; i++) { x.save(); x.scale(1 + i * .01, 1 + i * .01); H.drawBg(x, name, 0, 0, TK.W, TK.H, ax, ay); x.restore(); } return { 미리: n, 뒤: LIFE.bakes }; }, [name, ax, ay]); ok(`배경 다시 굽지 않음 ${g}`, r.미리 >= 2 && r.뒤 === r.미리, r); await c.close();
  }
  // 새 버전 단추: 설정을 열면 바로 보이고, 인터넷이 없으면 말해 주고, 누르면 다시 열려 '가장 새 버전'이라고 나온다. 화면이 열리기 전에 새 판으로 바뀌었어도 톱니에 점이 켜진다
  { const c = await b.newContext({ viewport: { width: 893, height: 584 }, screen: { width: 893, height: 533 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await c.newPage(); await p.goto(`${B}games/`); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await p.goto(`${B}games/`); await p.waitForTimeout(500); await p.tap('#gear');
    const up = await p.locator('#updBtn').boundingBox(); ok('새 버전 단추가 보이는 자리에', up && up.y >= 0 && up.y + up.height <= 533 && up.height >= 50, up); if (OUT) { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/a8_upd.png` }); }
    await c.setOffline(true); await p.tap('#updBtn'); await p.waitForTimeout(300); ok('인터넷이 없으면 말해 줌', (await p.textContent('#updState')).includes('연결돼 있지 않아요')); await c.setOffline(false);
    const [re] = await Promise.all([p.waitForNavigation({ timeout: 20000 }).then(() => true).catch(() => false), p.tap('#updBtn')]); await p.waitForTimeout(800); ok('단추를 누르면 다시 열리고 가장 새 버전이라고 나옴', re && await p.locator('#updState').isVisible() && (await p.textContent('#updState')).includes('가장 새 버전'));
    await p.addInitScript(() => { sessionStorage.setItem('tk-auto', Date.now()); let sent = false; new MutationObserver(() => { if (window.__had !== undefined && !sent) { sent = true; navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); } }).observe(document, { childList: true, subtree: true }); });
    await p.goto(`${B}games/`); ok('새 판이 있으면 톱니에 점', await p.waitForSelector('#gear.new', { timeout: 6000 }).then(() => true).catch(() => false)); if (OUT) await p.screenshot({ path: `${OUT}/a8_dot.png` }); await c.close(); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
