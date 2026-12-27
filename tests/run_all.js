// 전체 테스트 한 줄로: node tests/run_all.js [이름 일부...]   서로 상관없는 조각을 3개씩 동시에. 실패하면 종료 코드 1
const { spawn } = require('child_process'), path = require('path'), { games } = require('./_kit');
const J = [], add = (name, file, args = [], env = {}) => J.push({ name, file, args, env });
for (const d of ['iphoneSE', 'iphone14', 'galaxyS', 'ipadP', 'ipadL', 'galaxyTab']) add('frame ' + d, 'frame_test.js', [], { PART: 'demo:' + d });
for (const x of ['sleep:0', 'sleep:1', 'sleep:2', 'hub', 'pwa', 'heal']) add('frame ' + x, 'frame_test.js', [], { PART: x });
for (const x of ['old', 'new', 'list']) add('update ' + x, 'update_test.js', [], { PART: x });   // 설치된 기기에 새 버전이 뜨는지
for (const g of games().filter(g => !['peekaboo', 'rainbow-bubbles', 'draw', 'book'].includes(g))) for (const v of ['land', 'port']) add(`play ${g} ${v}`, 'play.js', [g], { VIEW: v });   // 그림책·그림그리기는 '한 판'이 없음
for (const v of ['desk', 'mob', 'tab']) add('rainbow ' + v, 'rainbow_test.js', [], { VIEW: v });
add('a8', 'a8_test.js');   // 기준 화면(갤럭시탭 A8)
for (const v of ['land', 'tab', 'port', 'ipad', 'phone', 'phoneL']) add('draw ' + v, 'draw_test.js', [], { VIEW: v });   // 그림그리기·색칠 놀이
for (const f of ['pk1', 'words_test', 'fav_test', 'hangul_test', 'home_test']) add(f, f + '.js');
const want = process.argv.slice(2), jobs = J.filter(j => !want.length || want.some(w => j.name.includes(w))), t0 = Date.now(); let bad = 0;
const next = () => new Promise(done => {
  const j = jobs.shift(); if (!j) return done(false);
  let out = ''; const s = Date.now(), c = spawn(process.execPath, [path.join(__dirname, j.file), ...j.args], { env: { ...process.env, ...j.env } });
  const kill = setTimeout(() => { out += '\nFAIL 3분 안에 안 끝남'; c.kill(); }, 180000);
  c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
  c.on('close', code => { clearTimeout(kill); if (code !== 0) bad++; console.log(`${code === 0 ? '통과' : '실패'} ${j.name} (${Math.round((Date.now() - s) / 1000)}초)` + (code === 0 ? '' : '\n' + out.split('\n').filter(l => !/^ok/.test(l)).join('\n').slice(0, 1500))); done(true); });
});
Promise.all([0, 1, 2].map(async () => { while (await next()); })).then(() => { console.log(bad ? `\n실패 ${bad}조각` : '\n전부 통과', Math.round((Date.now() - t0) / 1000) + '초'); process.exit(bad ? 1 : 0); });
