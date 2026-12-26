// 잔치 장면을 찍는다: node tests/party.js <저장폴더> <가로|세로: land|port> [게임...]  (게임마다 자동으로 놀아서 party 가 되면 세 장)
const { chromium } = require('playwright'), { serve } = require('./_kit');
(async () => {
  const [dir, ori, ...G] = process.argv.slice(2), B = await serve(), b = await chromium.launch(); require('fs').mkdirSync(dir, { recursive: true });
  await Promise.all(G.map(async g => {
    const c = await b.newContext({ viewport: ori === 'port' ? { width: 390, height: 844 } : { width: 1280, height: 712 }, serviceWorkers: 'block' }), p = await c.newPage();
    p.on('pageerror', e => console.log(g, String(e))); await p.goto(B + g + '/'); await p.waitForTimeout(1500);
    const end = Date.now() + 45000; let hit = false;
    while (Date.now() < end) {
      const s = await p.evaluate(() => ({ ph: __g.phase, a: __g.actions().slice(0, 1) }));
      if (s.ph === 'party') { hit = true; break; }
      for (const a of s.a) {
        if (a.type === 'path') { await p.mouse.move(a.pts[0].x, a.pts[0].y); await p.mouse.down(); for (const t of a.pts) await p.mouse.move(t.x, t.y, { steps: 2 }); await p.mouse.up(); }
        else if (a.type === 'hold') { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.waitForTimeout(a.ms); await p.mouse.up(); } else await p.mouse.click(a.x, a.y);
        await p.waitForTimeout(Math.min(a.wait || 100, 700));
      }
      if (!s.a.length) await p.waitForTimeout(60);
    }
    if (!hit) console.log(g, 'party 를 못 봄'); for (const k of [0, 1, 2]) { await p.waitForTimeout(650); await p.screenshot({ path: `${dir}/${ori}_${g}${k}.png` }); }
    await c.close();
  }));
  await b.close(); process.exit(0);
})();
