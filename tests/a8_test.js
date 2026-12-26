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
  for (const g of ['draw', 'coloring']) {
    const c = await b.newContext({ viewport: { width: 893, height: 584 }, screen: { width: 893, height: 533 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(`${B}${g}/`); await p.waitForTimeout(500); if (g === 'coloring') { await p.click('.card'); await p.waitForTimeout(400); }
    const low = await p.evaluate(() => Math.round(Math.max(...[...document.querySelectorAll('button')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect().bottom)))); if (OUT) await p.screenshot({ path: `${OUT}/a8_tall_${g}.png` }); console.log(low <= 533 ? 'ok  ' : 'FAIL', g, '높이를 크게 알려 줘도 맨 아래 단추가', low, '/ 533'); if (low > 533) bad++; await c.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
