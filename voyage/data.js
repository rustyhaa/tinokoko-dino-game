/* 여섯 바다와 열두 친구. 사는 곳·화석 나온 곳은 실제 자료를 따른다. */
{
  const c = V.hex, W = [1, 1, 1];
  // 하늘(top·mid·low) 바다(near·mid·hor) foam, 해 색과 자리(sx,sy: 화면 -1..1), 물비늘 gl, 그림에 곱하는 빛 amb
  const M = (top, midS, low, near, mid, hor, sunC, o = {}) => Object.assign({ top: c(top), midS: c(midS), low: c(low), near: c(near), mid: c(mid), hor: c(hor), foam: c(o.foamC || '#ffffff'), sunC: c(sunC), sx: .5, sy: .5, glow: .8, gl: .5, star: 0, ray: 0, ln: 1, fogK: .0062, vk: .3 }, o, { fog: c(o.fogC || low), amb: o.amb ? c(o.amb) : W, vg: c(o.vgC || '#8a7f98') });
  V.SEAS = [
    { id: 1, name: '서해', en: '우리 바다', lon: 124.6, lat: 35.6, whale: 'porpoise', dino: 'psitta', amp: .75,
      m: [M('#7fa9d6', '#f3c9b4', '#ffe9bd', '#2f8f9c', '#5fb4ac', '#f0d5b0', '#fff0b8', { sx: .45, sy: .22, gl: 1, amb: '#fff2e2' }), M('#5fb0e0', '#a5dcee', '#e9f6e4', '#1f8fa6', '#46b3b8', '#b4e2da', '#fff7cf', { sx: .55, sy: .62, gl: .45 }), M('#4f73b8', '#f0a58f', '#ffd38c', '#2b6f9a', '#6c93b4', '#ffc58f', '#ffe08a', { sx: -.4, sy: .2, gl: 1.1, amb: '#ffe3cc' })],
      far: ['hills'], isles: ['pineisle', 'hanok', 'lighthouse'], crit: ['gull', 'fish', 'moss', 'dolphin'], air: 'petal', airC: ['#ffd3dc', '#fff0f0'] },
    { id: 2, name: '태평양', en: '하와이', lon: -158, lat: 21, whale: 'humpback', dino: 'trike', amp: 1.25,
      m: [M('#2f9be0', '#7fd3f2', '#e3f7ef', '#0f8fc0', '#28b6cf', '#a5e6e2', '#fffbe0', { sx: -.5, sy: .7, gl: .35 }), M('#2a8ad8', '#86d6f4', '#f4f8e2', '#0a86bd', '#22b0cd', '#a8e8e0', '#fff6c8', { sx: .4, sy: .6, gl: .5 }), M('#5a55b0', '#ff9e8a', '#ffd98f', '#205f9f', '#7f7fb8', '#ffb98a', '#ffe58f', { sx: .1, sy: .24, gl: 1.2, amb: '#ffdcc6' })],
      far: ['volcano'], isles: ['palmisle', 'palmisle', 'palm'], crit: ['dolphin', 'fish', 'gull', 'buoy'], air: 'petal', airC: ['#ff9db5', '#ffe07a'] },
    { id: 3, name: '아마존', en: '남아메리카', lon: -53, lat: -1.5, whale: 'boto', dino: 'carno', amp: .42, river: 1,
      m: [M('#7cc8b0', '#c9ecc4', '#f6f5cf', '#4f9a7c', '#7ebc8c', '#d5e9b8', '#fff6b8', { sx: .2, sy: .6, gl: .4, amb: '#fbffe9', fogC: '#d9ecc0', fogK: .014 }), M('#5fb7a2', '#b4e2b0', '#eef2c0', '#3f8f78', '#6bb088', '#c5e0aa', '#fff2a8', { sx: -.3, sy: .5, gl: .5, amb: '#f6ffe2', fogC: '#cfe6b2', fogK: .014 }), M('#7a5aa8', '#ff9fae', '#ffd29a', '#7a5f96', '#c98aa0', '#ffc09a', '#ffe39a', { sx: .3, sy: .2, gl: 1.1, amb: '#ffd9d0', fogC: '#ffc3a8', fogK: .014 })],
      far: ['jungle'], isles: ['kapok', 'kapok', 'kapok'], crit: ['lily', 'log', 'lily', 'ptera'], air: 'leaf', airC: ['#a6dc7a', '#e9e07a'] },
    { id: 4, name: '대서양', en: '아프리카 옆 깊은 바다', lon: -24, lat: 27, whale: 'sperm', dino: 'spino', amp: 1.05,
      m: [M('#3f86c9', '#9fd0ea', '#fbe6bf', '#1b6ea6', '#3e97bd', '#e8d9b8', '#fff0b0', { sx: .5, sy: .45, gl: .8, amb: '#fff6e6' }), M('#3a6fb5', '#f2b98f', '#ffe0a0', '#1c5f98', '#4f86ac', '#f4c898', '#ffe79a', { sx: -.3, sy: .3, gl: 1, amb: '#ffe9d2' }), M('#1d2a63', '#4a5ba6', '#c58fb4', '#123a72', '#2d5a92', '#a886b2', '#ffe9b8', { sx: .3, sy: .4, gl: .8, star: .7, amb: '#c4c6ee', vgC: '#4a4a80' })],
      far: ['cliffs', 'hills'], isles: ['cliffs', 'moss'], crit: ['dolphin', 'plesio', 'gull', 'fish'], air: 'spark', airC: ['#fff3c0'] },
    { id: 5, name: '북극해', en: '얼음 바다', lon: 8, lat: 77, whale: 'narwhal', dino: 'iguano', amp: .5,
      m: [M('#6fa6dc', '#c4def2', '#fbeef0', '#3b8fb8', '#74bcd2', '#e3eef2', '#fff4e0', { sx: -.4, sy: .3, gl: .7, amb: '#f4f8ff' }), M('#39489a', '#8f8fd0', '#f0b8c8', '#2c5f9c', '#6a8cbf', '#d8b2cc', '#ffe6d0', { sx: .4, sy: .18, gl: .8, star: .35, amb: '#dcdcf6' }), M('#0b1440', '#16306b', '#2f6d8c', '#0f3a66', '#1c5378', '#3f8a9a', '#c8fff0', { sx: .5, sy: .55, gl: .35, star: 1, amb: '#98a8dc', vgC: '#303a70' })],
      far: ['peaks'], isles: ['berg1', 'berg2', 'berg1'], crit: ['floe', 'beluga', 'floe', 'fish'], air: 'snow', airC: ['#ffffff'] },
    { id: 6, name: '남극해', en: '펭귄 바다', lon: -58, lat: -61, whale: 'blue', dino: 'amarga', amp: 1.0,
      m: [M('#5aa7d8', '#bfe3f0', '#fdf3e4', '#237fae', '#58aec8', '#dcecea', '#fff6d8', { sx: .4, sy: .5, gl: .5, amb: '#f8fbff' }), M('#4c88cc', '#b8d8f0', '#ffe9dc', '#1f73a8', '#53a2c4', '#e2dfe0', '#fff0cc', { sx: -.3, sy: .4, gl: .7 }), M('#6b63b8', '#f4b3c2', '#ffe2b0', '#3a6aa8', '#8f9cc4', '#ffcfb0', '#ffeaa0', { sx: .3, sy: .24, gl: 1.1, amb: '#ffe6dc' })],
      far: ['peaks'], isles: ['berg2', 'berg1', 'penguins'], crit: ['penguins', 'floe', 'fish', 'penguins'], air: 'snow', airC: ['#ffffff', '#e8f4ff'] },
    { id: 7, name: '온 바다', en: '다 함께', lon: 172, lat: 6, whale: 'orca', dino: 'trex', amp: .7,
      m: [M('#0d1650', '#27408f', '#7f6fb8', '#123f78', '#2c5f98', '#7a78b8', '#fff2c0', { sx: .42, sy: .6, gl: .9, star: 1, amb: '#b4bcec', vgC: '#383a78' }), M('#0a1246', '#1c4a8a', '#3f9aa8', '#0f4478', '#23709a', '#58a8b0', '#d8fff0', { sx: .42, sy: .6, gl: 1, star: 1, amb: '#c4cff4', vgC: '#383a78' }), M('#4a63b8', '#ff9fb0', '#ffe3a0', '#2a6aa8', '#7a92c0', '#ffc8a0', '#fff0a8', { sx: .3, sy: .2, gl: 1.3, star: .15, amb: '#ffe6d6' })],
      far: ['hills'], isles: ['pineisle'], crit: ['jelly'], air: 'spark', airC: ['#fff3c0', '#c8f4ff'] },
  ];
  V.UW = [M('#3fb0d0', '#1a6fa8', '#0c3a74', '#1a5a90', '#1a5a90', '#1a5a90', '#dffaff', { ray: .55, amb: '#d4efff', fogC: '#1a6fa8', fogK: .02, vgC: '#3a5a90' }), M('#0f2a5c', '#081a42', '#040c26', '#0a1a40', '#0a1a40', '#0a1a40', '#9fe8ff', { ray: .0, amb: '#2a3f78', fogC: '#081a42', fogK: .016, vk: .75, vgC: '#101a40' })];
  V.SKY = M('#3f8fe0', '#a5d8f8', '#fff0dc', '#c9e0f7', '#f6f4fd', '#ffeadb', '#fffbe0', { sx: .4, sy: .55, gl: .25, ln: .25, amb: '#ffffff', foamC: '#ffffff', fogC: '#ffffff', fogK: .006 });
  V.GLOBE = M('#1c3f7c', '#3b78b4', '#a8d4dc', '#1c3f7c', '#1c3f7c', '#1c3f7c', '#fff0c8', { star: .8, glow: .5, sx: -.6, sy: .7, vgC: '#5a64a0' });
  // r: 그림이 오른쪽을 보면 1, 왼쪽을 보면 -1.  w: 바다에서의 크기
  V.PALS = {
    porpoise: { n: '상괭이', r: 1, w: 3.2, sea: 1, f: '서해와 남해에 사는 작은 고래. 등지느러미가 없고 얼굴이 웃는 것처럼 생겼어요.' },
    psitta: { n: '프시타코사우루스', r: 1, w: 2.4, sea: 1, dino: 1, f: '앵무새 부리를 닮은 입을 가진 공룡. 중국과 몽골에서 화석이 나왔어요.' },
    humpback: { n: '혹등고래', r: 1, w: 7.5, sea: 2, f: '거품으로 둥근 그물을 만들어 물고기를 모아요. 겨울이면 하와이로 와서 노래해요.' },
    trike: { n: '트리케라톱스', r: -1, w: 3.1, sea: 2, dino: 1, f: '얼굴에 뿔이 세 개. 북아메리카에서 화석이 나왔어요.' },
    boto: { n: '분홍돌고래', r: 1, w: 3.8, sea: 3, f: '강에 사는 돌고래. 비가 많이 와 숲이 물에 잠기면 나무 사이를 헤엄쳐요.' },
    carno: { n: '카르노타우루스', r: 1, w: 2.9, sea: 3, dino: 1, f: '눈 위에 뿔 두 개. 남아메리카 아르헨티나에서 화석이 나왔어요.' },
    sperm: { n: '향유고래', r: -1, w: 8.5, sea: 4, f: '아주 깊은 바다까지 잠수해요. 딸깍딸깍 소리로 이야기해요.' },
    spino: { n: '스피노사우루스', r: -1, w: 3.7, sea: 4, dino: 1, f: '등에 돛처럼 커다란 돌기. 북아프리카에서 화석이 나왔어요.' },
    narwhal: { n: '일각고래', r: -1, w: 4.4, sea: 5, f: '뿔처럼 보이지만 길게 자란 이빨이에요. 차가운 북극 바다에 살아요.' },
    iguano: { n: '이구아노돈', r: 1, w: 2.9, sea: 5, dino: 1, f: '엄지손가락이 뾰족한 공룡. 유럽에서 화석이 나왔어요.' },
    blue: { n: '대왕고래', r: -1, w: 17, sea: 6, f: '지구에서 가장 큰 동물이에요. 여름이면 남극 바다에서 크릴을 먹어요.' },
    amarga: { n: '아마르가사우루스', r: 1, w: 3.9, sea: 6, dino: 1, f: '목에 가시가 두 줄로 나란히. 남아메리카 아르헨티나에서 화석이 나왔어요.' },
    orca: { n: '범고래', r: -1, w: 5.2, sea: 7, f: '코코를 닮은 친구. 가족끼리 무리 지어 다녀요.' },
    trex: { n: '티라노사우루스', r: 1, w: 3.2, sea: 7, dino: 1, f: '티노를 닮은 친구. 북아메리카에서 화석이 나왔어요.' },
  };
  V.EXTRA = { dolphin: { n: '돌고래', r: 1, w: 2.6 }, beluga: { n: '벨루가', r: 1, w: 3 }, plesio: { n: '플레시오사우루스', r: 1, w: 3.4 }, ptera: { n: '프테라노돈', r: -1, w: 2.4 }, fish: { n: '물고기', r: -1, w: 1 }, jelly: { n: '해파리', r: 1, w: 1.4 } };
}
