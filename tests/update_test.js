// 설치된 기기에 새 버전이 뜨는지 (2026-12-26 "업데이트가 안 뜬다"의 재발 방지). PART=old | new | list
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'); const { ok, end } = require('./_kit');
const ROOT = path.join(__dirname, '..'), PART = process.env.PART || '', part = n => !PART || PART === n, sleep = s => new Promise(r => setTimeout(r, s * 1000));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json' }, sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12), read = f => fs.readFileSync(path.join(ROOT, f));
const SW = read('sw.js').toString(), FILES = JSON.parse(SW.match(/FILES = (\{[\s\S]*?\});/)[1]);
// 파일 몇 개를 바꾼 '다음 버전' 사이트를 만든다
const site = (tag, over) => { let sw = SW.replace(/VERSION = '[^']+'/, `VERSION = 'playground-${tag}'`); for (const f in over) sw = sw.replace(`"${f}": "${FILES[f]}"`, `"${f}": "${sha(over[f])}"`); return { ...over, 'sw.js': Buffer.from(sw) }; };
const hub = t => Buffer.from(read('games/index.html').toString().replace('</body>', `<i id="ver" hidden>${t}</i></body>`));
// 예전 방식: 전부 받아야 바뀌고, 켤 때마다 '내 것 말고 다 지우기'를 하던 sw.js 와 그때 첫 화면
const OLD = { 'games/index.html': Buffer.from(`<!doctype html><i id="ver">old</i><script>navigator.serviceWorker.register('../sw.js',{scope:'../'}).then(r=>r.update());navigator.serviceWorker.ready.then(r=>r.active.postMessage('fill'));const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)document.body.insertAdjacentHTML('beforeend','<b id=upd></b>')})</script>`),
  'sw.js': Buffer.from(`const VERSION='playground-old0000000',L=['./games/','./games/index.html','./shared/tk.js','./shared/play.js'];const fill=async()=>{const c=await caches.open(VERSION);for(const u of L)if(!await c.match(new URL(u,registration.scope).href))await c.add(new Request(new URL(u,registration.scope).href,{cache:'no-cache'}))};const tidy=()=>caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('playground-')&&k!==VERSION).map(k=>caches.delete(k))));oninstall=e=>e.waitUntil(fill().then(()=>skipWaiting()));onactivate=e=>e.waitUntil(clients.claim());onmessage=e=>e.waitUntil(fill().then(tidy));onfetch=e=>e.respondWith(caches.open(VERSION).then(async c=>{const h=await c.match(e.request,{ignoreSearch:true}),n=fetch(e.request);if(h)n.catch(()=>{});return h||n}))`) };
(async () => {
  if (part('list')) { const bad = Object.keys(FILES).filter(f => !fs.existsSync(path.join(ROOT, f)) || sha(read(f)) !== FILES[f]); ok('sw.js 지문이 지금 파일과 같음 (다르면 common/build_games.py 다시)', !bad.length, bad.slice(0, 5)); }
  if (!part('old') && !part('new')) return end();
  let cur = {}, delay = 0, got = [];
  const sv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]).slice(1); if (!u || u.endsWith('/')) u += 'index.html'; let d; try { d = cur[u] || read(u); } catch (e) { r.writeHead(404); return r.end(); } got.push(u); setTimeout(() => { r.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: '"' + sha(d) + '"' }); r.end(d); }, delay); });
  await new Promise(r => sv.listen(0, r)); const U = `http://localhost:${sv.address().port}/`, b = await chromium.launch();
  const ver = p => p.evaluate(() => (document.getElementById('ver') || {}).textContent || 'none').catch(() => '이동 중'), until = async (p, v, s) => { const t = Date.now(); while (Date.now() - t < s * 1000) { if (await ver(p) === v) return +((Date.now() - t) / 1000).toFixed(1); await sleep(.15); } return null; };
  const stored = p => p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).length; return o; });
  // 1) 예전 방식이 깔린 기기: 느린 인터넷에서 잠깐씩만 켜도 새 버전으로 넘어가는지
  if (part('old')) {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); cur = OLD; let p = await c.newPage(); await p.goto(U + 'games/'); await p.evaluate(() => navigator.serviceWorker.ready); await sleep(1); await p.goto(U + 'games/'); ok('예전 버전이 깔림', await ver(p) === 'old', await stored(p));
    cur = site('new1', { 'games/index.html': hub('v1') }); delay = 120; await p.close(); p = await c.newPage(); await p.goto(U + 'games/'); const t = Date.now(); let band = null; while (Date.now() - t < 9000 && band === null) { if (await p.$('#upd')) band = (Date.now() - t) / 1000; await sleep(.1); }
    ok('켜 둔 채 9초 안에 새 버전 알림', band !== null, { band, 저장: await stored(p) }); await p.close(); p = await c.newPage(); await p.goto(U + 'games/'); ok('다시 켜면 바로 새 버전', await ver(p) === 'v1', await ver(p));
    delay = 0; let s; for (let i = 0; i < 60; i++) { await sleep(.4); s = await stored(p); if (!Object.keys(s).some(k => k.startsWith('playground-')) && s['tkplay-files'] > Object.keys(FILES).length) break; } ok('나머지도 다 채우고 예전 저장은 지움', s['tkplay-files'] === Object.keys(FILES).length + 1 && !Object.keys(s).some(k => k.startsWith('playground-')), s);
    await c.close();
  }
  // 2) 새 방식끼리: 앱으로 돌아오기만 해도 바뀜, 바뀐 파일만 받음, 쓰는 중엔 띠, 인터넷 없이도 새 버전
  if (part('new')) {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), full = async p => { for (let i = 0; i < 80; i++) { const s = await stored(p); if (s['tkplay-files'] > Object.keys(FILES).length) return true; await sleep(.4); } return false; }, away = p => p.evaluate(() => { window.__h = true; Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__h }); document.dispatchEvent(new Event('visibilitychange')); }).catch(() => {}), back = p => p.evaluate(() => { window.__h = false; document.dispatchEvent(new Event('visibilitychange')); }).catch(() => {});
    cur = site('v1', { 'games/index.html': hub('v1') }); const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto(U + 'games/'); ok('처음 설치: 전부 저장', await full(p), await stored(p)); await p.goto(U + 'games/'); await sleep(21);   // 확인은 20초에 한 번
    cur = site('v2', { 'games/index.html': hub('v2'), 'voyage/main.js': Buffer.from(read('voyage/main.js') + '\n// v2') }); got = []; await away(p); await back(p); const t2 = await until(p, 'v2', 8); ok('앱으로 돌아오기만 해도 스스로 새 버전', t2 !== null, t2); await sleep(1.5); const ch = got.filter(f => f !== 'sw.js' && f !== 'games/index.html' && f !== 'voyage/main.js'); ok('바뀐 파일만 받음', !ch.length && got.length <= 6, got);
    await sleep(20); cur = site('v3', { 'games/index.html': hub('v3'), 'voyage/main.js': Buffer.from(read('voyage/main.js') + '\n// v3') }); await back(p); await p.mouse.click(700, 60); ok('쓰는 중엔 톱니에 점', await p.waitForSelector('#gear.new', { timeout: 8000 }).then(() => true).catch(() => false) && await ver(p) === 'v2', await ver(p)); await away(p); ok('홈으로 나가면 새 버전으로 준비됨', await until(p, 'v3', 6) !== null, await ver(p));
    // 설정 안 '새 버전 확인하기' 단추 한 번으로 (12-27)
    await full(p); cur = site('v4', { 'games/index.html': hub('v4'), 'voyage/main.js': Buffer.from(read('voyage/main.js') + '\n// v3') }); await p.click('#gear'); await p.click('#updBtn'); const t4 = await until(p, 'v4', 12); ok('단추를 누르면 새 버전', t4 !== null, t4); await sleep(.5); ok('바뀐 뒤 가장 새 버전이라고 말함', (await p.textContent('#updState')).includes('가장 새 버전'));
    await full(p); await sleep(1); await c.setOffline(true); await p.goto(U + 'games/'); const off = await ver(p); await p.goto(U + 'voyage/?from=play'); ok('인터넷 없이도 새 버전', off === 'v4' && await p.evaluate(async () => (await (await fetch('main.js')).text()).endsWith('// v3')), off); ok('오류 없음', !errs.length, errs); await c.close();
  }
  await b.close(); sv.close(); end();
})();
