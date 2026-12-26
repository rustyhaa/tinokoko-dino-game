// 기준 화면(갤럭시탭 A8, CLAUDE.md): 놀이 전부를 가로·세로로 열어 단추가 화면 밖으로 나가거나 옆으로 넘치지 않는지. OUT=폴더 를 주면 사진도 남긴다
const { chromium } = require('playwright'), { serve, games } = require('./_kit'), OUT = process.env.OUT || '';
(async () => {
  const B = await serve(), b = await chromium.launch(), jobs = []; let bad = 0;
  for (const g of ['games', ...games(), 'coloring', 'voyage']) for (const [w, h] of [[1280, 800], [800, 1280]]) jobs.push([g, w, h]);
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
  await b.close(); process.exit(bad ? 1 : 0);
})();
