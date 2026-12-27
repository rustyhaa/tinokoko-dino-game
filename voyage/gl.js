/* 그리는 엔진: 파도치는 바다 한 장 + 종이 인형처럼 세운 손그림. WebGL 만 쓰고 라이브러리는 없다.
   좌표: x 오른쪽, y 위, z 화면 안쪽. 바다 높이 함수 V.wave 는 셰이더와 똑같아야 배가 물에 붙는다. */
const V = window.V = { W: 1, H: 1, t: 0, dt: 0, q: 1, imgs: {} };
{
  const DEG = Math.PI / 180; let gl, two;
  V.lerp = (a, b, t) => a + (b - a) * t; V.clamp = (v, a, b) => v < a ? a : v > b ? b : v; V.rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a); V.pick = a => a[Math.random() * a.length | 0];
  V.ss = (a, b, x) => { x = V.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; V.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); V.hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mix3 = (a, b, t) => [V.lerp(a[0], b[0], t), V.lerp(a[1], b[1], t), V.lerp(a[2], b[2], t)]; V.mix3 = mix3;

  // ───────── 셰이더
  const H = 'precision highp float;';
  const NOI = 'uniform sampler2D uN;';
  const WAVE = `uniform vec4 uWv[4]; uniform float uPh[4]; uniform vec4 uBump[4]; uniform vec4 uRamp[2]; uniform float uAmp,uCz;
  vec3 wave(vec2 p){ float d=p.y-uCz, at=1./(1.+d*d*.00028); vec3 r=vec3(0.); for(int i=0;i<4;i++){ float a=dot(uWv[i].xy,p)+uPh[i], s=sin(a), c=cos(a); r+=vec3(s, uWv[i].x*c, uWv[i].y*c)*uWv[i].z; } r*=uAmp*at;
  for(int i=0;i<4;i++){ vec2 q=p-uBump[i].xy; float g=uBump[i].w*exp(-dot(q,q)/(uBump[i].z*uBump[i].z)); r+=vec3(g,-2.*q*g/(uBump[i].z*uBump[i].z)); }
  for(int i=0;i<2;i++){ float q=(p.x-uRamp[i].x)/uRamp[i].y, k=q>0.?1.9:.8, g=uRamp[i].z*exp(-q*q*k); r+=vec3(g,-2.*q*k*g/uRamp[i].y,0.); } return r; }`;
  const SRC = {
    sprite: [`${H} attribute vec2 a; uniform mat4 uP; uniform vec3 uPos; uniform vec2 uSize,uAn; uniform float uRot,uFlip; uniform vec4 uDef; varying vec2 v; varying float hy;
    void main(){ v=vec2(uFlip>0.?a.x:1.-a.x,1.-a.y); vec2 q=a, s=uSize; vec2 p=(a-uAn)*s; float T=uDef.x, A=uDef.y, F=uDef.z, X=uDef.w; float tx=uFlip>0.?a.x:1.-a.x;
      if(T>.5&&T<1.5){ float k=X>0.?1.-tx:tx; p.y+=A*s.y*(k*k*1.5+.06)*sin(F-k*2.6); p.x+=A*s.x*.12*k*cos(F-k*2.6)*(X>0.?1.:-1.)*uFlip; }
      else if(T<2.5&&T>1.5){ p.y+=A*s.y*q.x*sin(F-q.x*6.)+A*.5*s.y*q.x*sin(F*1.7-q.x*9.); p.x-=A*s.x*.1*q.x*(1.+sin(F)); }
      else if(T<3.5&&T>2.5){ p.x+=A*s.y*q.y*q.y*(sin(F+uPos.x)+.4*sin(F*2.3)); }
      else if(T<4.5&&T>3.5){ float k=abs(q.x-.5)*2.; p.y+=A*s.y*k*k*sin(F); p.x*=1.-.12*k*(1.+sin(F)); }
      else if(T<5.5&&T>4.5){ float k=sin(3.1416*q.y); p.x+=A*s.x*(k*(.55+.12*sin(F))+.05*sin(F*2.+q.y*7.)*(1.-q.y))+X*q.y*0.; p.y+=.02*s.y*sin(F*1.4+q.x*5.)*(1.-q.y); }
      else if(T>5.5&&T<6.5){ p.x+=A*s.x*(1.-q.y)*(1.-q.y)*sin(F+q.y*7.); p.x*=1.+A*.8*sin(F*1.3)*q.y; }
      float c=cos(uRot),n=sin(uRot); hy=uPos.y+p.x*n+p.y*c; gl_Position=uP*vec4(uPos.x+p.x*c-p.y*n,hy,uPos.z,1.); }`,
    `${H} uniform sampler2D uT; uniform vec4 uTint; uniform vec4 uAdd; uniform vec4 uFog; varying vec2 v; varying float hy;
    void main(){ vec4 c=texture2D(uT,v); if(c.a<.01) discard; vec3 r=c.rgb*uTint.rgb+uAdd.rgb*c.a*uAdd.a; r=mix(r,uFog.rgb*c.a,uFog.a); gl_FragColor=vec4(r,c.a)*uTint.a; }`],
    sea: [`${H} attribute vec2 a; uniform mat4 uP; uniform vec2 uX; varying vec3 w; varying vec2 sl; varying float d; varying vec2 nd; ${WAVE}
    void main(){ float z=uCz+uX.y+ (a.y*a.y*a.y*.985+a.y*.015)*300.; float x=a.x*(uX.x*(z-uCz)+3.); vec3 h=wave(vec2(x,z)); w=vec3(x,h.x,z); sl=h.yz; d=z-uCz; gl_Position=uP*vec4(x,h.x,z,1.); nd=gl_Position.xy/gl_Position.w; }`,
    `${H} ${NOI} uniform sampler2D uL; uniform vec3 uNear,uMid,uHor,uFoam,uSunC; uniform vec4 uSun; uniform vec2 uOff; uniform float uT,uLn,uGl,uAsp; varying vec3 w; varying vec2 sl; varying float d; varying vec2 nd;
    void main(){ vec2 q=w.xz+uOff; vec4 n=texture2D(uN,q*.021+vec2(uT*.006,0.)); vec4 m=texture2D(uN,q*vec2(.07,.11)-vec2(uT*.02,uT*.008));
      float dd=d*(.86+n.r*.3); vec3 c=mix(uNear,uMid,smoothstep(7.,34.,dd)); c=mix(c,uHor,smoothstep(34.,170.,dd));
      float li=sl.x*.55-sl.y*.35; float near=1.-smoothstep(20.,90.,d);
      c+=(uFoam-c)*clamp(li*.55,0.,.34)*near; c*=1.-clamp(-li*.34,0.,.2)*near; c*=.93+.14*n.g; c=mix(c,uFoam,smoothstep(.56,.8,m.r*.6+n.b*.4)*.13*near);
      vec2 u=q*vec2(.085,.135)+(n.rg-.5)*.1; float l=texture2D(uL,u+vec2(uT*.012,0.)).a*(1.-smoothstep(16.,60.,d)); float l2=texture2D(uL,q*vec2(.031,.052)+vec2(-uT*.004,.37)).a*smoothstep(10.,24.,d)*(1.-smoothstep(70.,150.,d));
      c=mix(c,uFoam,clamp((l*.62+l2*.5)*uLn,0.,1.));
      float ch=w.y+(m.g-.5)*1.5+(n.b-.5)*.5+l*.12; float cr=(smoothstep(.8,.88,ch)*.62+smoothstep(.98,1.03,ch)*.38)*near; c=mix(c,uFoam,cr*.86*uLn);
      float sx=(nd.x-uSun.x)*uAsp; float wd=.05+.22*(1.-smoothstep(0.,120.,d))+.06*uSun.z; float g=exp(-sx*sx/(wd*wd))*uGl; float sp=smoothstep(.52,.74,texture2D(uN,q*vec2(.05,.34)+vec2(uT*.05,-uT*.03)).b); c=mix(c,uSunC,clamp(g*(.16+sp*.85),0.,.92));
      gl_FragColor=vec4(c,1.); }`],
    sky: [`${H} attribute vec2 a; varying vec2 n; void main(){ n=a*2.-1.; gl_Position=vec4(n,.9999,1.); }`,
    `${H} ${NOI} uniform vec3 uTop,uMidS,uLow,uSunC; uniform vec4 uSun; uniform float uHz,uT,uAsp,uStar,uUw,uRay; uniform vec2 uOff; varying vec2 n;
    void main(){ vec2 p=vec2(n.x*uAsp,n.y); float y=n.y-uHz; vec4 b=texture2D(uN,p*vec2(.11,.16)+uOff*.0006); vec3 c;
      if(uUw>.5){ float k=clamp(n.y*.5+.5+(b.r-.5)*.16,0.,1.); c=mix(uLow,uMidS,smoothstep(0.,.55,k)); c=mix(c,uTop,smoothstep(.5,1.,k)); vec2 s=p-vec2(-.35*uAsp,1.9); float an=atan(s.x,-s.y); float r=0.; r+=smoothstep(.55,1.,sin(an*21.+uT*.23)*.5+.5)*.5; r+=smoothstep(.6,1.,sin(an*34.-uT*.31+1.)*.5+.5)*.4; c+=uSunC*r*uRay*smoothstep(-1.1,1.,n.y)*(.7+.5*b.g); }
      else { float k=clamp(y/(1.-uHz)+(b.r-.5)*.17,0.,1.); c=mix(uLow,uMidS,smoothstep(0.,.42,k)); c=mix(c,uTop,smoothstep(.36,1.,k)); float ds=length(p-vec2(uSun.x*uAsp,uSun.y)); c=mix(c,uSunC,exp(-ds*ds*3.2)*.55*uSun.w); c=mix(c,uSunC,exp(-ds*1.7)*.22*uSun.w);
        if(uStar>.01){ vec2 g=p*13.+uOff*.004, i=floor(g), f=fract(g); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)),dot(i,vec2(91.7,57.3))))*vec4(4375.85,2371.13,3147.31,1913.7)); vec2 o=vec2(h.r,h.b)*.8+.1; float r=length(f-o), tw=.55+.45*sin(uT*(1.+h.g*3.)+h.a*40.); c+=vec3(1.,.96,.82)*smoothstep(.09*h.g+.02,.0,r)*tw*uStar*smoothstep(-.02,.25,y)*step(.55,h.g); } }
      c*=.965+.07*b.g; gl_FragColor=vec4(c,1.); }`],
    fx: [`${H} attribute vec3 a; attribute vec2 b; attribute vec4 c; uniform mat4 uP; varying vec2 v; varying vec4 k; void main(){ v=b; k=c; gl_Position=uP*vec4(a,1.); }`,
    `${H} uniform sampler2D uT; varying vec2 v; varying vec4 k; void main(){ vec4 c=texture2D(uT,v); gl_FragColor=vec4(c.rgb*k.rgb,c.a)*k.a; }`],
    rib: [`${H} attribute vec3 a; attribute vec4 c; varying vec4 k; void main(){ k=c; gl_Position=vec4(a.xy,.9998,1.); }`, `${H} varying vec4 k; void main(){ gl_FragColor=vec4(k.rgb*k.a,0.); }`],
    globe: [`${H} attribute vec2 a; uniform vec4 uR; varying vec2 p; void main(){ p=(a*2.-1.)*1.25; gl_Position=vec4(uR.xy+p*uR.zw,0.,1.); }`,
    `${H} uniform sampler2D uT; ${NOI} uniform vec2 uRo; uniform vec4 uS[7]; uniform float uTm,uAll; varying vec2 p;
    void main(){ float r=length(p); if(r>1.25) discard; if(r>1.){ float g=exp(-(r-1.)*11.); gl_FragColor=vec4(vec3(.75,.93,1.)*g*.55,g*.35); return; }
      vec3 n=vec3(p,sqrt(1.-r*r)); float c=cos(uRo.y),s=sin(uRo.y); vec3 q=vec3(n.x,n.y*c+n.z*s,-n.y*s+n.z*c); float lon=atan(q.x,q.z)+uRo.x, lat=asin(clamp(q.y,-1.,1.));
      vec2 uv=vec2(fract(lon/6.283185+.5),.5-lat/3.141593); vec3 m=texture2D(uT,uv).rgb; float on=uAll; for(int i=0;i<7;i++){ vec3 k=uS[i].xyz; float a=acos(clamp(dot(vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon)),k),-1.,1.)); float w=(texture2D(uN,uv*vec2(8.,4.)).r-.5)*.22; on=max(on,1.-smoothstep(uS[i].w-.16,uS[i].w,a+w)); }
      float g=dot(m,vec3(.3,.55,.15)); vec3 se=mix(vec3(.62,.53,.42),vec3(.98,.93,.82),smoothstep(.15,.95,g)); m=mix(se,m*1.03,on);
      float li=dot(n,normalize(vec3(-.45,.55,.75))); m*=.62+.46*smoothstep(-.35,.8,li); m+=vec3(1.,.98,.9)*pow(max(li,0.),22.)*.16; m=mix(m,vec3(.8,.95,1.),pow(1.-n.z,3.)*.5); float e=1.-smoothstep(.988,1.,r); gl_FragColor=vec4(m*e,e); }`],
    post: [`${H} attribute vec2 a; varying vec2 n; void main(){ n=a; gl_Position=vec4(a*2.-1.,0.,1.); }`,
    `${H} uniform sampler2D uT; uniform vec2 uR; uniform vec4 uVg; varying vec2 n; void main(){ vec3 c=texture2D(uT,n*uR).rgb; vec2 q=n-.5; float v=1.-smoothstep(.32,.86,length(q*vec2(1.,.9)))*uVg.a; gl_FragColor=vec4(mix(uVg.rgb,vec3(1.),v)*c,1.); }`],
  };
  const P = {};
  const mkProg = ([vs, fs]) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o) + s.slice(0, 200)); gl.attachShader(p, o); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } return { p, u, a: k => gl.getAttribLocation(p, k) }; };
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const grid = (nx, ny, sym) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(sym ? i / nx * 2 - 1 : i / nx, j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } return { v: buf(new Float32Array(v)), i: buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER), n: ix.length }; };
  const tex = (src, rep, mip = true) => { const t = gl.createTexture(), w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !rep); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); const m = mip && two; if (m) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const w0 = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w0); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w0); return { t, w, h, r: h / w }; };
  let G1, GS, GP, T = {}, cv;

  // ───────── 이어지는 무늬: 얼룩, 물결 선, 종이결
  const noiseTex = () => { const n = 256, d = new Uint8ClampedArray(n * n * 4); const lay = (f0, oct) => { const o = new Float32Array(n * n); let amp = 1, tot = 0; for (let k = 0; k < oct; k++) { const f = f0 << k, g = Float32Array.from({ length: f * f }, Math.random); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0, a = V.ss(0, 1, u - i), b = V.ss(0, 1, v - j), i1 = (i + 1) % f, j1 = (j + 1) % f; o[y * n + x] += amp * V.lerp(V.lerp(g[j * f + i], g[j * f + i1], a), V.lerp(g[j1 * f + i], g[j1 * f + i1], a), b); } tot += amp; amp *= .55; } return o.map(z => V.clamp((z / tot - .5) * 1.7 + .5, 0, 1)); }; const L = [lay(4, 4), lay(16, 3), lay(9, 4), lay(32, 2)]; for (let i = 0; i < n * n; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = L[k][i] * 255; const c = document.createElement('canvas'); return { width: n, height: n, data: d }; };
  const rawTex = o => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.width, o.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(o.data.buffer)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return { t }; };
  const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  const lines = () => cvs(512, 512, c => { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = V.rnd(512), y = (i * 53 + V.rnd(26)) % 512, l = V.rnd(34, 92), w = V.rnd(2.4, 5); for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { c.lineWidth = w; c.globalAlpha = V.rnd(.75, 1); c.beginPath(); c.moveTo(x + ox - l, y + oy); c.quadraticCurveTo(x + ox - l * .5, y + oy - 13, x + ox, y + oy); c.quadraticCurveTo(x + ox + l * .5, y + oy + 11, x + ox + l, y + oy - 3); c.stroke(); } } });
  const paper = () => cvs(256, 256, c => { const d = c.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 249 + Math.random() * 7; d.data.set([v, v, v - 3, 255], i * 4); } c.putImageData(d, 0, 0); c.globalAlpha = .05; for (let i = 0; i < 300; i++) { c.strokeStyle = i % 2 ? '#fff' : '#8a7a60'; const x = V.rnd(256), y = V.rnd(256), a = V.rnd(6.3); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); } });
  // 작은 조각 그림 16칸(한 칸 128)
  const CELL = { foam: 0, drop: 1, spark: 2, note: 3, heart: 4, ring: 5, glow: 6, bubble: 7, leaf: 8, snow: 9, conf: 10, swirl: 11, petal: 12, note2: 13, puff: 14, dash: 15 }; V.CELL = CELL;
  const atlas = () => cvs(512, 512, c => { const at = (k, f) => { c.save(); c.translate((k % 4) * 128 + 64, (k >> 2) * 128 + 64); f(); c.restore(); }; const blob = (r, n, j) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = r * (1 + Math.sin(a * 3 + 1) * j + Math.sin(a * 5) * j * .7); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); };
    at(0, () => { c.fillStyle = '#fff'; blob(46, 40, .07); c.fill(); c.strokeStyle = 'rgba(120,175,205,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(-6, 4, 26, .4, 2.4); c.stroke(); });
    at(1, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -50); c.quadraticCurveTo(38, 6, 30, 24); c.arc(0, 22, 31, .1, 3.04); c.quadraticCurveTo(-38, 6, 0, -50); c.fill(); c.fillStyle = 'rgba(140,200,230,.6)'; c.beginPath(); c.ellipse(9, 26, 10, 16, .4, 0, 7); c.fill(); });
    at(2, () => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 12 : 54; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.fill(); });
    const note = f => { c.lineJoin = 'round'; c.lineCap = 'round'; for (const [w, s] of [[24, '#fff'], [10, '#3a2f28']]) { c.strokeStyle = s; c.fillStyle = s; c.lineWidth = w; f(); } }; const fill = s => { c.fillStyle = s; };
    at(3, () => { note(() => { c.beginPath(); c.moveTo(14, 26); c.lineTo(14, -36); c.quadraticCurveTo(22, -14, 34, -12); c.stroke(); c.beginPath(); c.ellipse(-3, 28, 18, 13, -.4, 0, 7); c.stroke(); }); fill('#fff'); c.beginPath(); c.ellipse(-3, 28, 16, 11, -.4, 0, 7); c.fill(); });
    at(13, () => { note(() => { c.beginPath(); c.moveTo(-20, 26); c.lineTo(-20, -32); c.lineTo(28, -40); c.lineTo(28, 16); c.stroke(); c.beginPath(); c.ellipse(-31, 28, 13, 10, -.4, 0, 7); c.stroke(); c.beginPath(); c.ellipse(17, 18, 13, 10, -.4, 0, 7); c.stroke(); }); fill('#fff'); for (const [x, y] of [[-31, 28], [17, 18]]) { c.beginPath(); c.ellipse(x, y, 11, 8, -.4, 0, 7); c.fill(); } });
    at(4, () => { c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(-66, 0, -44, -50, 0, -20); c.bezierCurveTo(44, -50, 66, 0, 0, 46); c.fillStyle = '#fff'; c.fill(); });
    at(5, () => { c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 54, 0, 7); c.stroke(); });
    at(6, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); });
    at(7, () => { const g = c.createRadialGradient(-10, -14, 10, 0, 0, 52); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(.8, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.stroke(); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 34, 3.5, 4.5); c.stroke(); });
    at(8, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-46, 10); c.quadraticCurveTo(0, -46, 48, -8); c.quadraticCurveTo(4, 38, -46, 10); c.fill(); c.strokeStyle = 'rgba(60,90,50,.5)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-46, 10); c.lineTo(34, -5); c.stroke(); });
    at(9, () => { c.fillStyle = '#fff'; blob(30, 30, .08); c.fill(); }); at(10, () => { c.fillStyle = '#fff'; c.fillRect(-34, -20, 68, 40); });
    at(11, () => { c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-58, 18); c.lineTo(20, 18); c.arc(20, -8, 26, 1.57, -2.4, true); c.stroke(); });
    at(12, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 46); c.quadraticCurveTo(-46, 0, -12, -44); c.lineTo(0, -30); c.lineTo(12, -44); c.quadraticCurveTo(46, 0, 0, 46); c.fill(); });
    at(14, () => { c.fillStyle = 'rgba(255,255,255,.95)'; for (const [x, y, r] of [[-22, 10, 28], [18, 12, 32], [0, -14, 32]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
    at(15, () => { c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-50, 0); c.quadraticCurveTo(0, -14, 50, 0); c.stroke(); }); });

  V.init = canvas => { cv = canvas; const o = { alpha: false, antialias: false, depth: true, powerPreference: 'high-performance' }; gl = canvas.getContext('webgl2', o); two = !!gl; gl = gl || canvas.getContext('webgl', o); if (!gl) return false;
    for (const k in SRC) P[k] = mkProg(SRC[k]); G1 = grid(12, 8); GS = grid(84, 110, true); GP = grid(1, 1); T.n = rawTex(noiseTex()); T.l = tex(lines(), true); gl.bindTexture(gl.TEXTURE_2D, T.l.t); T.pap = tex(paper(), true); T.at = tex(atlas(), false);
    V.pb = gl.createBuffer(); V.pi = (() => { const ix = new Uint16Array(MAXP * 6); for (let i = 0; i < MAXP; i++) ix.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6); return buf(ix, gl.ELEMENT_ARRAY_BUFFER); })(); V.rb = gl.createBuffer(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true; };
  V.load = async (n, on) => { if (V.imgs[n]) return V.imgs[n]; let im = null; for (let i = 0; i < 4 && !im; i++) { const q = new Image(); let u = 'img/' + n + '.webp', b = null; try { const r = await fetch(u); if (r.ok) u = b = URL.createObjectURL(await r.blob()); } catch (e) { /* 파일로 바로 연 경우 */ } q.src = u; try { await q.decode(); im = q; } catch (e) { await new Promise(ok => setTimeout(ok, 500 * (i + 1))); } if (b) URL.revokeObjectURL(b); } if (!im) { im = document.createElement('canvas'); im.width = im.height = 2; } const t = V.imgs[n] || (V.imgs[n] = tex(im, false)); on && on(); return t; };
  V.addTex = (n, w, h, f) => { V.imgs[n] = tex(cvs(w, h, f), false); };
  V.resize = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 1.6) * V.q; V.W = w; V.H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); V.asp = w / h; };

  // ───────── 카메라
  const cam = V.cam = { x: 0, y: 3.2, z: -11, p: .13, fov: 40, roll: 0, sh: 0 }; let M = new Float32Array(16), cp, sp, F;
  V.setCam = () => { const s = cam.sh, px = cam.x + (s ? (Math.random() - .5) * s : 0), py = cam.y + (s ? (Math.random() - .5) * s : 0); cp = Math.cos(cam.p); sp = Math.sin(cam.p); F = 1 / Math.tan(cam.fov * DEG / 2); const a = F / V.asp, N = .3, Z = 520, A = (Z + N) / (Z - N), B = -2 * Z * N / (Z - N), cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
    // 열 우선. vx=x, vy=y*cp+z*sp, vz=-y*sp+z*cp  → 화면 (기울임은 vx,vy 를 돌림)
    const c = [[a * cr, F * sr, 0, 0], [-a * sr * cp, F * cr * cp, -sp * A, -sp], [-a * sr * sp, F * cr * sp, cp * A, cp]], dx = 0, dy = -py, dz = -cam.z; V.cx = px; // x 는 카메라 기준으로 넘긴다(먼 거리 정밀도)
    M.set([...c[0], ...c[1], ...c[2], c[1][0] * dy + c[2][0] * dz, c[1][1] * dy + c[2][1] * dz, c[1][2] * dy + c[2][2] * dz + B, c[1][3] * dy + c[2][3] * dz]); V.hz = Math.tan(cam.p) * F; };
  V.proj = (x, y, z) => { const X = x - V.cx, o = [0, 1, 3].map(i => M[i] * X + M[4 + i] * y + M[8 + i] * z + M[12 + i]); return { x: (o[0] / o[2] * .5 + .5) * V.W, y: (.5 - o[1] / o[2] * .5) * V.H, s: F / o[2] * V.H / 2, w: o[2] }; };
  V.unproj = (sx, sy, y0 = 0) => { const nx = (sx / V.W * 2 - 1) * V.asp / F, ny = (1 - sy / V.H * 2) / F, dy = ny * cp - sp, dz = ny * sp + cp; const t = dy < -.012 ? (y0 - cam.y) / dy : 90; return { x: cam.x + nx * t, z: cam.z + dz * t, up: dy >= -.012 }; };
  V.at = (sx, sy, z) => { const nx = (sx / V.W * 2 - 1) * V.asp / F, ny = (1 - sy / V.H * 2) / F, dy = ny * cp - sp, dz = ny * sp + cp, t = (z - cam.z) / dz; return { x: cam.x + nx * t, y: cam.y + dy * t }; };   // 깊이 z 평면에서 손가락 자리

  // ───────── 파도
  V.amp = 1; const WV = [[.42, .13, .30, 1.15], [.21, -.24, .34, .8], [.88, .52, .11, 1.9], [1.5, -.9, .05, 2.7]]; V.bump = [0, 1, 2, 3].map(() => [0, 0, 1, 0]); V.ramp = [[0, 1, 0, 0], [0, 1, 0, 0]];
  V.wave = (x, z) => { const d = z - cam.z, at = 1 / (1 + d * d * .00028); let h = 0; for (const w of WV) h += Math.sin(w[0] * x + w[1] * z + w[3] * V.t) * w[2]; h *= V.amp * at; for (const b of V.bump) if (b[3]) { const q = (x - b[0]) ** 2 + (z - b[1]) ** 2; h += b[3] * Math.exp(-q / (b[2] * b[2])); } for (const r of V.ramp) if (r[2]) { const q = (x - r[0]) / r[1]; h += r[2] * Math.exp(-q * q * (q > 0 ? 1.9 : .8)); } return h; };
  const setWave = u => { gl.uniform4fv(u.uWv, WV.flat()); gl.uniform1fv(u.uPh, WV.map(w => (w[0] * V.cx + w[3] * V.t) % 6.283185307)); gl.uniform4fv(u.uBump, V.bump.flatMap(b => [b[0] - V.cx, b[1], b[2], b[3]])); gl.uniform4fv(u.uRamp, V.ramp.flatMap(b => [b[0] - V.cx, b[1], b[2], b[3]])); gl.uniform1f(u.uAmp, V.amp); gl.uniform1f(u.uCz, cam.z); };

  const attr = (l, n, s = 0, o = 0) => { if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, s, o); };
  const off = p => { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); gl.useProgram(p.p); };
  const bind = (t, u, loc) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, u); };
  const drawGrid = (g, p) => { gl.bindBuffer(gl.ARRAY_BUFFER, g.v); attr(p.a('a'), 2); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); };

  // ───────── 종이 인형: V.spr('그림', x, y, z, 너비, {ax, ay, rot, flip, def, a, tint, add, sub, lit})
  let list = []; const LV = V.LV = { amb: [1, 1, 1], fog: [1, 1, 1], fogK: 0 };
  V.spr = (n, x, y, z, w, o) => { const t = V.imgs[n]; if (t && Math.abs(z - cam.z) > .5) list.push({ t, x, y, z, w, o: o || {} }); };
  V.fxAt = (z, f) => list.push({ z, f });
  const DF = [0, 0, 0, 0]; let cur;
  const spr = (e, p, under) => { const o = e.o, u = p.u, h = e.w * e.t.r * (o.sy || 1), k = o.lit ?? 0, A = LV.amb, a = o.a ?? 1, ti = o.tint || [1, 1, 1], d = e.z - cam.z; bind(e.t.t, 0, u.uT); gl.uniform3f(u.uPos, e.x - V.cx, e.y, e.z); gl.uniform2f(u.uSize, e.w * (o.sx || 1), h); gl.uniform2f(u.uAn, o.ax ?? .5, o.ay ?? 0); gl.uniform1f(u.uRot, o.rot || 0); gl.uniform1f(u.uFlip, o.flip ? -1 : 1); gl.uniform4fv(u.uDef, o.def || DF);
    if (under) { gl.uniform4f(u.uTint, .35, .6, .8, a * .34); gl.uniform4f(u.uAdd, ...V.under, .35); gl.uniform4f(u.uFog, 0, 0, 0, 0); } else { gl.uniform4f(u.uTint, V.lerp(A[0], 1, k) * ti[0], V.lerp(A[1], 1, k) * ti[1], V.lerp(A[2], 1, k) * ti[2], a); const ad = o.add || DF; gl.uniform4f(u.uAdd, ad[0], ad[1], ad[2], ad[3] || 0); gl.uniform4f(u.uFog, ...LV.fog, V.clamp((o.fog ?? (1 - Math.exp(-Math.max(0, d - 18) * LV.fogK))) * (1 - k * .6), 0, .92)); }
    gl.drawElements(gl.TRIANGLES, G1.n, gl.UNSIGNED_SHORT, 0); };
  V.under = [.2, .5, .7];

  // ───────── 알갱이(물보라, 음표, 눈, 꽃잎…)
  const MAXP = 2600, ps = V.ps = []; let pd = new Float32Array(MAXP * 4 * 9);
  V.part = (k, x, y, z, o) => { if (ps.length < 1000) ps.push(Object.assign({ k: CELL[k], x, y, z, vx: 0, vy: 0, vz: 0, g: 0, s: .3, s2: null, r: 0, vr: 0, l: 1, t: 0, c: [1, 1, 1], a: 1, dr: 0 }, o)); };
  const dots = []; V.noDots = () => dots.length = 0; V.dot = (k, x, y, z, o) => dots.length < 380 && dots.push(Object.assign({ k: CELL[k], x, y, z, s: .3, s2: null, r: 0, l: 1, t: .5, fd: 9, c: [1, 1, 1], a: 1 }, o));   // 한 프레임만 보이는 조각
  V.stepParts = dt => { for (let i = ps.length; i--;) { const p = ps[i]; p.t += dt; if (p.t >= p.l || (p.wet && p.vy < 0 && p.y < V.wave(p.x, p.z) - .1)) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; } if (p.dr) { const k = Math.exp(-p.dr * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; } };
  const quad = (o, n, p) => { const k = p.t / p.l, s = (p.s2 === null ? p.s : V.lerp(p.s, p.s2, 1 - (1 - k) * (1 - k))) * .5, a = p.a * Math.min(1, (1 - k) * (p.fd || 3)) * Math.min(1, p.t * (p.fi || 30)), c = p.k % 4 / 4, r = (p.k >> 2) / 4, m = .004, cs = Math.cos(p.r) * s, sn = Math.sin(p.r) * s, A = p.lit ? 1 : 0, L = LV.amb; const col = [p.c[0] * V.lerp(L[0], 1, A), p.c[1] * V.lerp(L[1], 1, A), p.c[2] * V.lerp(L[2], 1, A), a];
    const N = p.flat && s > 1.1 ? Math.min(6, Math.ceil(s / .8)) : 1; if (n + N * N > MAXP) return n;   // 큰 물거품은 잘게 나눠 파도 굴곡에 붙인다
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++, n++) for (let i = 0; i < 4; i++) { const fu = (gx + (i & 1)) / N, fv = (gy + (i >> 1)) / N, sx = fu * 2 - 1, sy = fv * 2 - 1, qx = sx * cs - sy * sn, qy = sx * sn + sy * cs, b = (n * 4 + i) * 9; if (p.flat) { const X = p.x + qx, Z = p.z + qy * .8; o[b] = X - V.cx; o[b + 1] = V.wave(X, Z) + .05; o[b + 2] = Z; } else { o[b] = p.x + qx - V.cx; o[b + 1] = p.y + qy * (p.sq || 1); o[b + 2] = p.z; } o[b + 3] = c + V.lerp(m, .25 - m, fu); o[b + 4] = r + V.lerp(.25 - m, m, fv); o.set(col, b + 5); } return n; };
  const drawParts = (arr, add) => { if (!arr.length) return; const p = P.fx; let n = 0; for (const q of arr) n = quad(pd, n, q); off(p); gl.uniformMatrix4fv(p.u.uP, false, M); bind(T.at.t, 0, p.u.uT); gl.bindBuffer(gl.ARRAY_BUFFER, V.pb); gl.bufferData(gl.ARRAY_BUFFER, pd.subarray(0, n * 36), gl.DYNAMIC_DRAW); attr(p.a('a'), 3, 36, 0); attr(p.a('b'), 2, 36, 12); attr(p.a('c'), 4, 36, 20); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, V.pi); if (add) gl.blendFunc(gl.ONE, gl.ONE); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); if (add) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); cur = null; };

  // ───────── 오로라 띠: 화면 좌표(-1..1) 점들을 커튼처럼 늘어뜨린다
  V.ribbons = []; const drawRibbons = () => { if (!V.ribbons.length) return; const p = P.rib, K = Math.min(1, 1.5 / V.ribbons.reduce((s, r) => s + r.a, .01)); off(p); gl.blendFunc(gl.ONE, gl.ONE); for (const r of V.ribbons) { const n = r.p.length; if (n < 2) continue; const d = new Float32Array(n * 3 * 7 * 2); let k = 0; const row = (f1, a1, f2, a2, mixc) => { for (let i = 0; i < n; i++) { const q = r.p[i], e = Math.min(1, i / 5, (n - 1 - i) / 5), w = r.a * K * e * (.62 + .38 * Math.sin(V.t * 1.7 + i * .55 + r.s) * Math.sin(V.t * .6 + i * .21)), x = q[0] + Math.sin(V.t * .5 + i * .3 + r.s) * .012, y = q[1] + Math.sin(V.t * .7 + i * .24 + r.s) * .02, h = r.h * (.8 + .3 * Math.sin(i * .7 + r.s + V.t * .4)); const c = mix3(r.c1, r.c2, .5 + .5 * Math.sin(i * .16 + r.s + V.t * .25)); d.set([x, y + h * f1, 0, ...mix3(c, r.c3, mixc[0]), w * a1, x, y + h * f2, 0, ...mix3(c, r.c3, mixc[1]), w * a2], k); k += 14; } }; row(-.1, 0, .06, .85, [0, 0]); const n1 = k / 7; row(.06, .85, 1, 0, [0, 1]); gl.bindBuffer(gl.ARRAY_BUFFER, V.rb); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, k), gl.DYNAMIC_DRAW); attr(p.a('a'), 3, 28, 0); attr(p.a('c'), 4, 28, 12); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n1); gl.drawArrays(gl.TRIANGLE_STRIP, n1, k / 7 - n1); } gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };

  // ───────── 한 장면 그리기. e: 바다·하늘 색 묶음
  V.frame = (e, o = {}) => { gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); LV.amb = e.amb; LV.fog = e.fog; LV.fogK = e.fogK; V.under = e.near; const asp = V.asp;
    let p = P.sky, u = p.u; off(p); bind(T.n.t, 0, u.uN); gl.uniform3fv(u.uTop, e.top); gl.uniform3fv(u.uMidS, e.midS); gl.uniform3fv(u.uLow, e.low); gl.uniform3fv(u.uSunC, e.sunC); gl.uniform4f(u.uSun, e.sx, e.sy, 0, e.glow); gl.uniform1f(u.uHz, V.hz); gl.uniform1f(u.uT, V.t); gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uStar, e.star); gl.uniform1f(u.uUw, o.uw ? 1 : 0); gl.uniform1f(u.uRay, e.ray || 0); gl.uniform2f(u.uOff, V.cx, 0); drawGrid(GP, p); drawRibbons();
    if (o.globe) { p = P.globe; u = p.u; off(p); const g = o.globe; bind(V.imgs.world.t, 0, u.uT); bind(T.n.t, 1, u.uN); gl.uniform4f(u.uR, g.x, g.y, g.r / asp, g.r); gl.uniform2f(u.uRo, g.lon, g.lat); gl.uniform4fv(u.uS, g.s); gl.uniform1f(u.uAll, g.all || 0); drawGrid(GP, p); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    list.sort((a, b) => b.z - a.z); const bz = o.bz ?? 0, bgP = [], fgP = [], add = [], lowP = []; for (const q of ps.concat(dots)) (q.flat && Math.max(q.s, q.s2 || 0) > 2.6 ? lowP : q.add ? add : q.z > bz ? bgP : fgP).push(q);
    const under = []; cur = null; const use = () => { if (cur !== P.sprite) { cur = P.sprite; off(cur); gl.uniformMatrix4fv(cur.u.uP, false, M); gl.bindBuffer(gl.ARRAY_BUFFER, G1.v); attr(cur.a('a'), 2); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G1.i); } };
    if (!o.noSea) { p = P.sea; u = p.u; off(p); gl.uniformMatrix4fv(u.uP, false, M); setWave(u); gl.uniform2f(u.uX, asp / F * 1.18, 1.2); bind(T.n.t, 0, u.uN); bind(T.l.t, 1, u.uL); gl.uniform3fv(u.uNear, e.near); gl.uniform3fv(u.uMid, e.mid); gl.uniform3fv(u.uHor, e.hor); gl.uniform3fv(u.uFoam, e.foam); gl.uniform3fv(u.uSunC, e.sunC); gl.uniform4f(u.uSun, e.sx, e.sy, V.amp, 0); gl.uniform2f(u.uOff, V.cx % 4000, 0); gl.uniform1f(u.uT, V.t); gl.uniform1f(u.uLn, e.ln ?? 1); gl.uniform1f(u.uGl, e.gl); gl.uniform1f(u.uAsp, asp); gl.disable(gl.BLEND); drawGrid(GS, p); gl.enable(gl.BLEND); }
    gl.depthMask(false); if (!o.noSea) { gl.depthFunc(gl.GREATER); for (const s of list) if (s.o && s.o.sub) { use(); spr(s, cur, true); } gl.depthFunc(gl.LEQUAL); }
    drawParts(lowP); let bg = false; for (const s of list) { if (!bg && s.z <= bz) { bg = true; drawParts(bgP); } if (s.f) { s.f(); cur = null; continue; } use(); spr(s, cur); } if (!bg) drawParts(bgP); drawParts(fgP); drawParts(add, true); list = []; dots.length = 0;
    gl.disable(gl.DEPTH_TEST); if (V.q > .72) { p = P.post; off(p); gl.blendFunc(gl.DST_COLOR, gl.ZERO); bind(T.pap.t, 0, p.u.uT); gl.uniform2f(p.u.uR, cv.width / 256, cv.height / 256); gl.uniform4f(p.u.uVg, ...(e.vg || [.55, .5, .6]), e.vk ?? .4); drawGrid(GP, p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    if (V.snap) { const f = V.snap; V.snap = null; f(cv); } };
}
