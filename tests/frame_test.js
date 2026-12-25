const { chromium } = require('playwright');
const { serve, games: allGames, ok, end, OUT } = require('./_kit');
// PART=demo:<기기> | sleep | hub | pwa 로 한 부분만 (나눠서 동시에 돌릴 때). 없으면 전부
const PART = process.env.PART || '', part = n => !PART || PART === n;
const GAMES = allGames(), NO_DEMO = ['draw'];   // 그림그리기는 시범 없음 (바로 그리는 도화지)
const DEV = {
  iphoneSE: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  iphone14: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
  galaxyS: { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.6 },
  ipadP: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  ipadL: { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  galaxyTab: { viewport: { width: 800, height: 1280 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const R = { demo: {}, home: {}, sleep: {}, hub: {}, pwa: {}, errs: [] };
// 저장 목록(sw.js PRECACHE) 중 아직 저장 안 된 파일
const missing = p => p.evaluate(async () => {
  const src = await (await fetch('/sw.js', { cache: 'no-store' })).text(), v = src.match(/VERSION = ['"]([^'"]+)/)[1], list = JSON.parse(src.match(/PRECACHE = (\[[\s\S]*?\]);/)[1]);
  const c = await caches.open(v), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  return list.map(u => new URL(u, location.origin + '/').pathname).filter(u => !have.has(u)).map(decodeURIComponent);
});
const waitFull = async p => { const t0 = Date.now(); while (Date.now() - t0 < 40000) { if (!(await missing(p)).length) return; await p.waitForTimeout(300); } };
(async () => {
  const B = await serve(), b = await chromium.launch();
  const page = async (dev) => { const ctx = await b.newContext(DEV[dev]); const p = await ctx.newPage(); p.on('pageerror', e => R.errs.push(dev + ': ' + e)); return { ctx, p }; };
  // 1) 모든 게임 × 기기 6종: 별 시범이 뜨는지, 집 버튼 위치·크기, 레이아웃 스크린샷
  for (const dev of Object.keys(DEV).filter(d => part('demo:' + d))) {
    const { ctx, p } = await page(dev);
    for (const g of GAMES) {
      await p.goto(B + g + '/');
      let seen = null; const t0 = Date.now();
      while (Date.now() - t0 < (NO_DEMO.includes(g) ? 600 : 7000)) { const s = await p.evaluate(() => window.__frame && __frame.demoSay); if (s) { seen = s; break; } await p.waitForTimeout(150); }
      if (dev === 'iphone14' || dev === 'ipadL') { await p.waitForTimeout(500); await p.screenshot({ path: OUT + `fr_${dev}_${g}.png` }); }
      const hb = await p.evaluate(() => { const r = document.getElementById('tkhome').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; });
      ok(`${dev}/${g} 별 시범·집 버튼`, (NO_DEMO.includes(g) || !!seen) && hb[0] >= 0 && hb[1] >= 0 && hb[2] >= 60, { seen, hb });
    }
    await ctx.close();
  }
  // 2) 집 버튼: 톡 방식으로 바뀌어 home_test.js 에서 따로 확인
  // 3) 잘 시간: 잠듦 → 게임 멈춤·입력 무시 → 해 버튼 1초 꾹으로 깨움
  if (part('sleep')) for (const [dev, g] of GAMES.map((g, i) => [['ipadL', 'iphone14', 'galaxyTab'][i % 3], g])) {
    const { ctx, p } = await page(dev); const cdp = await ctx.newCDPSession(p);
    await p.goto(B + g + '/'); await p.evaluate(() => localStorage.setItem('tk-sleep', JSON.stringify({ min: 10, until: Date.now() - 1000 })));
    await p.reload(); await p.waitForTimeout(3500);
    const sleeping = await p.evaluate(() => __frame.sleeping);
    await p.screenshot({ path: OUT + `fr_sleep_${g}.png` });
    const snap = () => p.evaluate(() => window.__pk ? __pk.objs.map(o => o.st).join() : window.__tk ? __tk.pops : window.__g ? JSON.stringify([__g.phase, __g.rounds, __g.next, __g.idx, __g.found, __g.spots && __g.spots.map(s => s.d)]) : '');
    const before = await snap();
    const cx = DEV[dev].viewport.width / 2, cy = DEV[dev].viewport.height * 0.55;
    for (let i = 0; i < 4; i++) { await p.touchscreen.tap(cx + i * 30, cy); await p.waitForTimeout(150); }
    await p.keyboard.press('a'); await p.waitForTimeout(300);
    const unchanged = (await snap()) === before;
    const sun = await p.evaluate(() => { const r = document.getElementById('tksun').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.touchscreen.tap(sun.x, sun.y); await p.waitForTimeout(400);
    const stillAfterTap = await p.evaluate(() => __frame.sleeping);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...sun, id: 9 }] }); await p.waitForTimeout(1250);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(800);
    const r = { sleeping, gameFrozen: unchanged, sunTapNoWake: stillAfterTap, wokeAfterHold: !(await p.evaluate(() => __frame.sleeping)), cleared: await p.evaluate(() => localStorage.getItem('tk-sleep') === null) };
    ok(`${dev}/${g} 잘 시간`, Object.values(r).every(Boolean), r);
    await ctx.close();
  }
  // 4) 놀이터 화면: 도움말, 잘 시간 설정
  if (part('hub')) for (const dev of ['iphoneSE', 'ipadP']) {
    const { ctx, p } = await page(dev);
    await p.goto(B + 'games/'); await p.waitForTimeout(800);
    await p.click('#gear'); await p.click('#sleepSeg button[data-min="20"]');   // 설정은 톱니 안 (2026-12 첫 화면 개편)
    await p.screenshot({ path: OUT + `fr_hub_${dev}.png`, fullPage: true });
    const sx = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    R.hub[dev] = { tipOpen: await p.evaluate(() => !document.querySelectorAll('.tip')[2].hidden), sleepSaved: await p.evaluate(() => JSON.parse(localStorage.getItem('tk-sleep')).min), stateText: await p.textContent('#sleepState'), noSideScroll: sx };
    ok(dev + ' 놀이터 설정', R.hub[dev].sleepSaved === 20 && sx, R.hub[dev]);
    await ctx.close();
  }
  // 5) 앱 하나·오프라인·예전 게임별 등록 정리
  if (part('pwa')) {
    const { ctx, p } = await page('ipadL');
    await p.goto(B + 'bath/'); await p.waitForTimeout(400);
    await p.evaluate(() => navigator.serviceWorker.register('sw.js', { scope: './' }));   // 예전처럼 게임 폴더에 따로 등록된 상태를 흉내
    await p.waitForTimeout(800);
    R.pwa.oldRegBefore = await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r => r.scope.replace(location.origin, '')));
    await p.goto(B + 'games/'); await p.waitForTimeout(500);
    R.pwa.rootActive = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return r.scope.replace(location.origin, '') + ' ' + !!r.active; });
    await p.goto(B + 'bath/'); await p.waitForTimeout(1500);
    R.pwa.regsAfter = await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r => r.scope.replace(location.origin, '')));
    R.pwa.manifest = await p.evaluate(async () => { const j = await (await fetch('../games/manifest.webmanifest')).json(); return j.name + '|' + j.start_url + '|' + j.scope + '|' + j.display; });
    ok('앱 등록은 하나', R.pwa.rootActive === '/ true' && R.pwa.regsAfter.join() === '/', R.pwa);
    await waitFull(p);
    await ctx.setOffline(true);
    for (const g of GAMES.concat(['games', 'coloring', 'voyage'])) {
      const on = await p.goto(B + g + '/').then(r => r && r.ok()).catch(() => false); await p.waitForTimeout(700);
      const sprites = await p.evaluate(async () => { let n = 0; for (const s of ['tino_jump_v2', 'coco_jump_v2']) { const r = await fetch('../shared/assets/' + s + '.webp').catch(() => null); if (r && r.ok) n++; } return n; });
      ok('비행기 모드 ' + g, on && sprites === 2, { on, sprites });
      if (g === 'voyage') ok('비행기 모드 대항해 그림·소리 전부', await p.waitForSelector('#title.ready', { timeout: 20000 }).then(() => p.evaluate(async () => { for (const f of ['img/narwhal.webp', 'img/orca.webp', 'snd/v_where.mp3', 'jua.woff2']) if (!(await fetch(f).catch(() => 0)).ok) return false; return true; })).catch(() => false));
    }
    await ctx.close();
  }
  // 6) 첫 설치 때 못 받은 파일: 다음에 열면 다시 받아 채우고, 비행기 모드에서도 열림
  if (part('heal')) {
    let cut = true; const LOST = ['/shared/play.js', '/meet/game.js', '/shared/voice/b01.mp3'];
    const B2 = await serve(u => cut && LOST.includes(u)), { ctx, p } = await page('ipadL');
    await p.goto(B2 + 'games/'); await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => 1), new Promise(r => setTimeout(r, 15000))])); await p.waitForTimeout(3000);
    const m1 = await missing(p); ok('끊긴 파일이 빠진 채 설치됨(상황 만들기)', m1 !== null && LOST.every(x => m1.includes(x)), m1);
    cut = false; await p.goto(B2 + 'games/'); await waitFull(p);
    ok('다시 열면 빠진 파일을 채움', (await missing(p)).length === 0, await missing(p));
    await ctx.setOffline(true); await p.goto(B2 + 'meet/'); await p.waitForTimeout(1200);
    ok('채운 뒤 비행기 모드에서 만나기 열림', await p.evaluate(() => !!(window.__g && window.H && H.voices.size > 100)));
    await ctx.close();
  }
  ok('오류 없음', !R.errs.filter(e => !/heal/.test(e)).length, R.errs); await b.close(); end();
})();
