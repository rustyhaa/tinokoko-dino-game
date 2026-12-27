const { chromium } = require('playwright');
const { serve, games: allGames, ok, end, OUT } = require('./_kit');
(async () => {
  const URL = await serve() + 'rainbow-bubbles/';
  const browser = await chromium.launch();
  const res = {};
  for (const cfg of [
    { name: 'desk', viewport: { width: 1280, height: 720 } },
    { name: 'mob', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    { name: 'tab', viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true },
  ].filter(c => !process.env.VIEW || c.name === process.env.VIEW)) {
    const ctx = await browser.newContext(cfg);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(URL);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: OUT + 'v2_' + cfg.name + '_1_start.png' });
    const tapAt = (x, y) => cfg.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    // touch drag via CDP
    let dragPops = null;
    if (cfg.hasTouch) {
      await tapAt(5, cfg.viewport.height - 5); // audio unlock tap on empty sand
      const cdp = await ctx.newCDPSession(page);
      const before = await page.evaluate(() => __tk.pops);
      // 방울은 떠다니므로 옮길 때마다 지금 자리를 다시 재서 따라간다 (한 번만 재면 컴퓨터가 바쁠 때 빗나갔다)
      const near = at => page.evaluate(at => { const L = __tk.bubbles.filter(b => b.grow >= 1 && b.y > 110).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y)); return L[0] ? { x: L[0].x, y: L[0].y } : null; }, at);
      const at = { x: 10, y: cfg.viewport.height / 2 }; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
      for (let k = 0; k < 30; k++) {
        const t = await near(at); if (t) { at.x += (t.x - at.x) * .4; at.y += (t.y - at.y) * .4; }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      dragPops = (await page.evaluate(() => __tk.pops)) - before;
    }
    for (let k = 0; k < 200; k++) {
      const st = await page.evaluate(() => {
        const need = __tk.flags.map((f, i) => f ? -1 : i).filter(i => i >= 0);
        const b = __tk.bubbles.find(b => b.grow >= 1 && b.y > 30 && need.includes(b.c));
        return { need: need.length, party: __tk.party, b: b && { x: b.x, y: b.y } };
      });
      if (st.need === 0 || st.party > 0) break;
      if (k === 3) await page.screenshot({ path: OUT + 'v2_' + cfg.name + '_2_mid.png' });
      if (st.b) await tapAt(st.b.x, st.b.y);
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(700);
    await page.screenshot({ path: OUT + 'v2_' + cfg.name + '_3_party.png' });
    await page.waitForTimeout(4900);
    await page.screenshot({ path: OUT + 'v2_' + cfg.name + '_4_fade.png' });
    await page.waitForTimeout(2000);
    // 실패 없음 확인: 10초 방치 후에도 방울은 계속 나온다
    await page.waitForTimeout(10000);
    const fin = await page.evaluate(() => ({ party: +__tk.party.toFixed(2), lit: __tk.flags.filter(Boolean).length, parties: __tk.parties, pops: __tk.pops, audio: __tk.audio, bubbles: __tk.bubbles.length }));
    await page.screenshot({ path: OUT + 'v2_' + cfg.name + '_5_idle.png' });
    ok(cfg.name + ' 무지개 완성', fin.parties >= 1, fin); ok(cfg.name + ' 방치해도 방울이 나옴', fin.bubbles > 0, fin); if (cfg.hasTouch) ok(cfg.name + ' 끌어서 터뜨리기', dragPops >= 1, { dragPops }); ok(cfg.name + ' 오류 없음', !errs.length, errs);
    await ctx.close();
  }
  await browser.close(); end();
})();
