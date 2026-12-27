// 테스트 공통: 저장소를 스스로 찾아 임시 서버로 띄우고(빈 포트 자동), 합격/실패를 가린다
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'shots') + '/';
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
// block(경로) 이 true 면 503 (받기 실패 흉내)
exports.serve = block => new Promise(res => {
  const s = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (block && block(u)) { r.writeHead(503); return r.end(); }
    fs.readFile(path.join(ROOT, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(e ? '' : d); });
  });
  s.listen(0, () => { s.unref(); res(`http://localhost:${s.address().port}/`); });
});
// 게임 목록은 build_games.py 가 정본
exports.games = () => cp.execFileSync('python3', ['-B', '-c', "import sys; sys.path.insert(0,'common'); import build_games as b; print(' '.join(list(b.GAMES) + b.STANDALONE))"], { cwd: ROOT }).toString().trim().split(/\s+/);
let bad = 0;
exports.ok = (name, c, d) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c || d === undefined ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)))); };
exports.end = () => { console.log(bad ? `실패 ${bad}건` : '통과'); process.exit(bad ? 1 : 0); };
exports.OUT = OUT; exports.ROOT = ROOT;
process.on('unhandledRejection', e => { console.log('FAIL 실행 중 멈춤 — ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
