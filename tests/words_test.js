// 쉬운 단어·이번 주 단어·낱글자 음성·녹음 표시·차례로 녹음·색칠 놀이 집 버튼 확인 (서버는 이 파일이 직접 띄움)
//  node tests/words_test.js   → 실패가 있으면 종료 코드 1
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); });
});
let bad = 0;
const ok = (name, c, d = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + (d === '' ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)))); };
srv.listen(0, async () => {
  const B = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const open = async (url, cfg, view) => {
    const c = await b.newContext({ viewport: view || { width: 1280, height: 712 }, hasTouch: true, permissions: ['microphone'], serviceWorkers: 'block' });
    if (cfg) await c.addInitScript(v => { if (!localStorage.getItem('tk-hangul')) localStorage.setItem('tk-hangul', JSON.stringify(v)); }, cfg);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) p.errs.push(r.status() + ' ' + r.url()); });
    await p.goto(B + url); await p.waitForTimeout(900); return p;
  };
  const picks = async () => {
    const p = await open('book/');
    const R = await p.evaluate(() => {
      const run = (cfg, o, n = 4) => {
        H.saveCfg(Object.assign({ names: ['', ''], stage: 2, focus: [], fav: ['공룡', '고래'] }, cfg));
        const l = []; let dup = 0; for (let i = 0; i < 600; i++) { const g = H.pick(n, Object.assign({ pic: true }, o)).map(x => x.w); if (new Set(g).size !== n) dup++; l.push(...g); } return { l, dup };
      };
      const long = l => l.filter(w => [...w].length > 3).length, bat = c => (c.charCodeAt(0) - 0xAC00) % 28 > 0;
      const s2 = run({}), s1 = run({ stage: 1 }), v = run({}, { voiced: true }), old = run({ long: true }), tr = run({}, { treat: true }), nm = run({ names: ['김하늘별님', '바다'], stage: 1 }, { pic: false });
      const f = run({ focus: ['ㄱ', 'ㅂ'] }), wk = H.weekWords();
      const animal1 = run({ stage: 1 }, { cat: 'animal' });
      H.saveCfg({ names: ['', ''], stage: 2, focus: [], fav: ['공룡', '고래'] });
      return { dup: s2.dup + s1.dup + v.dup + f.dup, s2: long(s2.l), s1: s1.l.filter(w => w !== '공룡' && ([...w].length > 2 || [...w].some(bat))).length, a1: long(animal1.l), old: long(old.l) / old.l.length, tr: long(tr.l) / tr.l.length,
        v: v.l.filter(w => ![...w].every(c => H.voices.has(c))).length, vn: new Set(v.l).size, name: nm.l.includes('김하늘별님'), wk, wkShare: f.l.filter(w => wk.includes(w)).length / f.l.length, same: H.voices.size, ex: H.JAMO.map(j => j + H.example(j).w).join(' ') };
    });
    ok('한 판에 같은 단어 없음', R.dup === 0); ok('2단계: 네 글자 넘는 단어 없음', R.s2 === 0); ok('1단계: 두 글자까지, 받침 없음(공룡 제외)', R.s1 === 0); ok('1단계 동물만 골라도 쉬움', R.a1 === 0);
    ok('긴 이름 켜면 나옴', R.old > 0.3, R.old); ok('까꿍: 긴 이름은 넷 중 하나', Math.abs(R.tr - 0.25) < 0.01, R.tr);
    ok('낱글자 놀이 단어는 모두 음성 있음', R.v === 0 && R.vn > 20, R.vn + '가지'); ok('긴 아이 이름도 나옴', R.name);
    ok('이번 주 단어 3~5개', R.wk.length >= 3 && R.wk.length <= 5, R.wk); ok('이번 주 단어가 절반 가까이', R.wkShare > 0.4 && R.wkShare < 0.75, R.wkShare); console.log('     보기:', R.ex);
    ok('오류 없음(단어)', !p.errs.length, p.errs);
  };
  const steps = async () => {   // 발자국·달리기·실로폰·방울이 실제로 쓰는 글자
    for (const g of ['run', 'steps']) {
      const p = await open(g + '/'), w = [];
      for (let i = 0; i < 6; i++) { w.push(await p.evaluate(() => { const x = __g.word; return x && x.w ? x.w : x; })); await p.reload(); await p.waitForTimeout(400); }
      const un = await p.evaluate(l => l.filter(x => x && !H.isVoiced(x)), w); ok(g + ' 단어', w.every(Boolean) && !un.length && w.every(x => [...x].length <= 3), w); ok('오류 없음(' + g + ')', !p.errs.length, p.errs);
    }
  };
  const rec = async () => {
    const p = await open('games/', { names: ['하늘', ''], stage: 2, focus: ['ㄱ'], fav: ['공룡', '고래'] });
    await p.screenshot({ path: OUT + '/w_home.png' });
    const fit = await p.evaluate(() => { const g = document.getElementById('grid'); return { n: g.children.length, sh: g.scrollHeight, ch: g.clientHeight }; });
    ok('카드 17개가 탭 A8 가로 한 화면에', fit.n === 17 && fit.sh <= fit.ch, fit);
    await p.click('#gear'); ok('이번 주 단어 표시', /이번 주 단어: ./.test(await p.textContent('#weekWords')), await p.textContent('#weekWords'));
    await p.click('#voiceBox summary'); ok('처음엔 녹음 0개', (await p.textContent('#recState')) === '녹음한 글자 0개', await p.textContent('#recState'));
    await p.click('#wizBtn'); ok('첫 순서는 아이 이름', (await p.textContent('#wizWord')) === '하늘');
    await p.click('#wizRec'); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/w_wiz.png' });
    await p.waitForFunction(() => document.getElementById('wizNext').textContent === '다음', null, { timeout: 5000 }); await p.click('#wizNext');
    ok('다음 낱말로', (await p.textContent('#wizWord')) === '티노');
    const base = await p.evaluate(() => H.voices.get('티노'));
    await p.click('#wizRec'); await p.waitForTimeout(900); await p.click('#wizRec'); await p.waitForFunction(() => H.recs.has('티노'), null, { timeout: 4000 });
    await p.waitForFunction(() => document.getElementById('wizNext').textContent === '다음'); await p.click('#wizStop');
    ok('녹음 2개로 셈', /^녹음한 글자 2개/.test(await p.textContent('#recState')), await p.textContent('#recState'));
    await p.reload(); await p.waitForTimeout(900); ok('다시 열어도 2개', await p.evaluate(() => H.recs.size === 2 && H.voices.get('티노').startsWith('blob:')));
    await p.click('#gear'); await p.click('#voiceBox summary'); await p.selectOption('#recKey', '티노'); await p.click('#delBtn'); await p.waitForFunction(() => !H.recs.has('티노'));
    ok('지우면 기본 음성으로 돌아감', (await p.evaluate(() => H.voices.get('티노'))) === base && /티노/.test(base) === false && /\.mp3$/.test(base), base);
    await p.click('#longSeg button[data-v="1"]'); ok('긴 이름 설정 저장', await p.evaluate(() => H.cfg().long === true && H.isEasy('티라노사우루스')));
    ok('오류 없음(설정)', !p.errs.length, p.errs);
  };
  const color = async () => {
    const p = await open('coloring/?from=play'); ok('놀이터에서 오면 집 버튼', await p.isVisible('#back')); await p.screenshot({ path: OUT + '/w_color.png' });
    await p.click('#cards .card'); await p.waitForTimeout(500); ok('색칠 중엔 집 버튼 숨김', !(await p.isVisible('#back')));
    await p.click('#home'); await p.click('#back'); await p.waitForURL(/\/games\//); ok('집 버튼 → 놀이터', true);
    const q = await open('coloring/', null, { width: 390, height: 844 }); ok('링크로 열면 집 버튼 없음', !(await q.isVisible('#back')));
    const r = await open('coloring/?from=play', null, { width: 390, height: 844 }); await r.screenshot({ path: OUT + '/w_color_phone.png' });
    ok('오류 없음(색칠)', !p.errs.concat(q.errs).length, p.errs.concat(q.errs));
  };
  const res = await Promise.allSettled([picks(), steps(), rec(), color()]);
  res.forEach(x => { if (x.status === 'rejected') ok('실행 중 멈춤', false, String(x.reason).slice(0, 400)); });
  await b.close(); srv.close(); console.log(bad ? `\n실패 ${bad}건` : '\n모두 통과'); process.exit(bad ? 1 : 0);
});
