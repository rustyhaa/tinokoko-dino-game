// 절정 장면(shared/finale.js)을 찍는다: node tests/finale.js <저장폴더> [장면...]  가로·세로, 앞·가운데·톡 한 뒤
const { chromium } = require('playwright'), { serve } = require('./_kit');
const SC = { voyage: ['boat', { friends: ['사자', '토끼', '게', '고래'] }], surf: ['bath', { friends: ['범고래', '도토리'] }], train: ['shapes', { friends: ['고래', '나비', '딸기', '라디오'], letters: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ'] }], balloon: ['blow', { friends: ['고래', '나비'], word: '티노' }], night: ['stars', { friends: ['나비', '티라노사우루스'] }], parade: ['meet', { friends: ['트리케라톱스', '디플로도쿠스', '티라노사우루스', '스테고사우루스', '파라사우롤로푸스'], bg: 'bg_pk_forest' }] };
(async () => {
  const [dir, ...only] = process.argv.slice(2), B = await serve(), b = await chromium.launch(); require('fs').mkdirSync(dir, { recursive: true });
  for (const k of only.length ? only : Object.keys(SC)) await Promise.all([['land', 1280, 712], ['port', 390, 844]].map(async ([o, width, height]) => {
    const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => console.log(k, o, String(e))); await p.goto(B + SC[k][0] + '/?fin=1'); await p.waitForTimeout(2200);
    await p.evaluate(([k, a]) => { window.__done = 0; FIN.run(k, a, () => window.__done++); }, [k, SC[k][1]]);
    await p.waitForTimeout(450); await p.screenshot({ path: `${dir}/${o}_${k}0.png` }); await p.waitForTimeout(2300); await p.screenshot({ path: `${dir}/${o}_${k}1.png` });
    await p.mouse.click(width * 0.7, height * 0.45); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${o}_${k}2.png` });
    await p.waitForFunction(() => window.__done === 1 && !FIN.on, null, { timeout: 25000 }).catch(() => console.log(k, o, '안 끝남')); await p.close();
  }));
  await b.close(); process.exit(0);
})();
