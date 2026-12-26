// 모든 화면을 한 장씩 찍는다: node tests/shot.js <저장폴더> [게임...]
const { chromium } = require('playwright'), { serve } = require('./_kit');
(async () => {
  const [dir, ...only] = process.argv.slice(2), B = await serve(), b = await chromium.launch(); require('fs').mkdirSync(dir, { recursive: true });
  const G = only.length ? only : 'games peekaboo shapes stars steps run book meet band draw coloring bath boat garden blow rainbow-bubbles'.split(' ');
  for (const [n, o] of [['land', { viewport: { width: 1280, height: 712 } }], ['port', { viewport: { width: 390, height: 844 } }]]) {
    const c = await b.newContext({ ...o, serviceWorkers: 'block' });
    for (const g of G) {
      const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
      await p.goto(B + g + '/'); await p.waitForTimeout(+process.env.WAIT || 3000); await p.screenshot({ path: `${dir}/${n}_${g}.png` });
      if (errs.length) console.log(n, g, errs.slice(0, 3)); await p.close();
    }
  }
  await b.close(); process.exit(0);
})();
