/* Offline raising vignettes. Native 320 x 180 scenery, with feet registered at y=148. */
(function (g, doc) {
  'use strict';

  const script = doc.currentScript;
  const assetRoot = script && script.src ? new URL('../assets/raising-anim/', script.src) : null;
  const prefKey = 'ojousama_raising_anim';
  const alphabet = '.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&()_+-=<>?[]{}|~';
  const attempted = new Map();
  const spriteCache = new Map();
  const crownToFeet = new WeakMap();
  const tiles = new Map();
  const backdrops = new Map();
  const blue = '#1658eb', ice = '#87dded', white = '#fffdf4', gold = '#e8bd72';
  const navy = '#344f79', wood = '#976c57', lightWood = '#dfb787';
  const tau = Math.PI * 2;
  const round = Math.round;
  const tiers = ['small', 'medium', 'large'];
  const gainsOrder = [['body', '体能'], ['mind', '心智'], ['mana', '魔力适性'], ['charm', '气质']];
  const scenes = new Map(Object.entries({
    meditate: ['静心冥想', 'garden'],
    shape: ['元素塑形', 'terrace'],
    control: ['魔力制御', 'terrace'],
    run: ['清晨慢跑', 'garden'],
    sword: ['基础剑术', 'terrace'],
    footwork: ['霁馆步法', 'terrace'],
    field: ['野外实战', 'wild'],
    read: ['窗边读书', 'study'],
    lecture: ['学院课堂', 'study'],
    cram: ['灯下备考', 'night'],
    etiquette: ['礼仪课', 'salon'],
    tea_party: ['庭院茶会', 'garden'],
    family: ['家人相伴', 'salon'],
    rest: ['午后小憩', 'garden'],
    errand: ['打工委托', 'village'],
    level_up: ['等级提升', 'terrace'],
    bottleneck: ['等级瓶颈', 'wild'],
    breakthrough: ['等阶突破', 'terrace']
  }));
  const generic = ['成长收获', 'terrace'];
  let enabledInMemory = true;
  let storageWriteFailed = false;
  let active = null;

  function isEnabled() {
    if (storageWriteFailed) return enabledInMemory;
    try {
      const value = g.localStorage.getItem(prefKey);
      return value !== '0' && value !== 'false';
    } catch (_) { /* Storage is optional in offline/private windows. */ }
    return enabledInMemory;
  }

  function setEnabled(value) {
    enabledInMemory = Boolean(value);
    try {
      g.localStorage.setItem(prefKey, enabledInMemory ? '1' : '0');
      storageWriteFailed = false;
    } catch (_) { storageWriteFailed = true; }
    if (!enabledInMemory) skip();
  }

  function lookFor(age) {
    if (age >= 15) return 'north';
    if (age >= 12) return 'academy';
    return age >= 4 ? 'child' : 'toddler';
  }

  function loadLook(look) {
    const registered = g.RAISING_PIXEL_SPRITES && g.RAISING_PIXEL_SPRITES[look];
    if (registered) return Promise.resolve(registered);
    if (!assetRoot) return Promise.resolve(null);
    if (!attempted.has(look)) {
      attempted.set(look, new Promise(resolve => {
        const tag = doc.createElement('script');
        tag.src = new URL('sylvia_' + look + '.js', assetRoot).href;
        tag.onload = tag.onerror = () => {
          tag.remove();
          resolve((g.RAISING_PIXEL_SPRITES || {})[look] || null);
        };
        doc.head.append(tag);
      }));
    }
    return attempted.get(look);
  }

  function surface(w, h, paint) {
    const canvas = doc.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    if (paint) paint(c);
    return canvas;
  }

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  // Scan-convert hard-edged facets once. Subpixel antialiasing would blur diagonal pixels.
  function poly(c, color, points) {
    c.fillStyle = color;
    const ys = points.map(p => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const hits = [];
      const scan = y + 0.5;
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] > scan) !== (b[1] > scan)) {
          hits.push(a[0] + (scan - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const x = Math.ceil(hits[i] - 0.5);
        c.fillRect(x, y, Math.ceil(hits[i + 1] - 0.5) - x, 1);
      }
    }
  }

  function decode(bank, pose) {
    const w = bank.w, h = bank.h;
    const rows = bank.poses && bank.poses[pose];
    if (![64, 128].includes(w) || h !== w || !Array.isArray(rows) || rows.length !== h || !Array.isArray(bank.palette)) return null;
    const canvas = surface(w, h);
    const c = canvas.getContext('2d'), pixels = c.createImageData(w, h);
    const colors = bank.palette.map(hex => parseInt(String(hex).slice(1), 16));
    let top = h;
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      if (typeof row !== 'string') return null;
      let x = 0, cursor = 0;
      while (cursor < row.length) {
        const index = alphabet.indexOf(row[cursor++]);
        let count = 1;
        if (row[cursor] === '*') {
          const start = ++cursor;
          while (row[cursor] >= '0' && row[cursor] <= '9') cursor++;
          count = Number(row.slice(start, cursor));
        }
        if (index < 0 || index >= colors.length || count < 1 || x + count > w) return null;
        if (index) {
          if (y < top) top = y;
          const rgb = colors[index];
          for (let i = 0; i < count; i++) {
            const offset = (y * w + x + i) * 4;
            pixels.data[offset] = rgb >> 16;
            pixels.data[offset + 1] = (rgb >> 8) & 255;
            pixels.data[offset + 2] = rgb & 255;
            pixels.data[offset + 3] = 255;
          }
        }
        x += count;
      }
      if (x !== w) return null;
    }
    c.putImageData(pixels, 0, 0);
    const feet = bank.feet || [];
    const footX = Number.isFinite(feet[0]) ? feet[0] : w / 2;
    const footY = Number.isFinite(feet[1]) ? feet[1] : h - 4;
    const scale = 128 / w;
    const frame = w === 128 && footX === 64 && footY === 124 ? canvas :
      surface(128, 128, target => target.drawImage(canvas,
      64 - round(footX * scale), 124 - round(footY * scale), 128, 128));
    if (top < h) crownToFeet.set(frame, round(footY * scale) - top * scale);
    return frame;
  }

  const costumes = {
    toddler: [60, '#b87088', '#f6ccd2'], child: [94, '#428a91', '#b2ece4'],
    academy: [106, '#315fa9', '#90b8e9'], north: [110, '#39758b', '#a3d8df']
  };

  function fallback(look, pose) {
    const [stature, cloth, trim] = costumes[look];
    const seated = pose === 'sit_read', bow = pose === 'curtsy';
    const skin = '#f4cbb7', silver = '#e5edf6', shade = '#9bafc9';
    return surface(128, 128, c => {
      // Scale vertices before scan conversion, retaining single-pixel silhouette edges.
      const unit = stature / 100;
      const X = x => 64 + round(x * unit);
      const Y = y => 124 - round(y * unit);
      const facet = (color, ...points) => poly(c, color, points.map(([x,y]) => [X(x),Y(y)]));
      const band = (color,x,y,w,h) => rect(c,X(x),Y(y),Math.max(1,round(w*unit)),Math.max(1,round(h*unit)),color);
      if (pose === 'lie') {
        facet(shade,[-49,2],[-47,15],[-40,24],[-27,27],[-17,21],[-12,8],[-19,0],[-47,0]);
        facet(silver,[-47,7],[-45,16],[-38,23],[-29,25],[-22,21],[-29,15],[-31,5]);
        facet(skin,[-32,13],[-25,20],[-18,18],[-15,12],[-18,8],[-26,6]);
        band(navy,-26,15,6,1);
        facet(cloth,[-18,10],[-12,17],[-1,19],[10,16],[29,10],[40,10],[41,1],[-19,0]);
        facet(trim,[-13,14],[-3,17],[9,15],[5,11],[-9,10]);
        band(skin,-5,17,9,3);
        band(navy,38,8,9,8);
        return;
      }
      const seat = 28 / unit;
      const crown = seated ? Math.min(99,seat+55) : bow ? 90 : 100;
      const belt = seated ? seat+6 : bow ? 38 : 43;
      const dx = bow ? 4 : 0;
      facet(shade,[-14,crown-15],[-3,crown-12],[1,belt+3],[-19,belt-5],[-24,belt-2]);
      let far = -8, near = 9;
      if (pose === 'run_a') { far = -23; near = 21; }
      if (pose === 'run_b') { far = 18; near = -18; }
      if (seated) { far = 17; near = 22; }
      for (const foot of [far,near]) {
        facet('#bed0df',[-5,belt-4],[9,belt-4],[foot+4,7],[foot-2,5]);
        facet(navy,[foot-3,10],[foot+3,10],[foot+4,4],[foot+9,3],[foot+9,0],[foot-3,0]);
      }
      facet(cloth,[-10,crown-28],[8,crown-28],[13,belt],[bow?26:20,seated?seat:16],[-21,seated?seat:17],[-12,belt]);
      facet(trim,[-5,belt],[2,belt],[-2,seated?seat+2:19],[-15,seated?seat+1:18]);
      band(gold,-12,belt+1,24,2);
      facet(skin,[-6+dx,crown-8],[10+dx,crown-7],[15+dx,crown-15],[13+dx,crown-24],[6+dx,crown-29],[-5+dx,crown-26]);
      facet(silver,[-17+dx,crown-14],[-13+dx,crown-4],[-4+dx,crown],[5+dx,crown],[13+dx,crown-5],[16+dx,crown-12],[9+dx,crown-10],[6+dx,crown-15],[2+dx,crown-12],[-4+dx,crown-22],[-9+dx,crown-37],[-16+dx,crown-32]);
      band(white,-9+dx,crown-5,10,1);
      band(navy,8+dx,crown-16,5,2);
      band('#44b4dc',10+dx,crown-18,3,2);
      band(gold,-14+dx,crown-22,5,3);
      if (look==='north') band('#f6f1e6',-12,crown-28,23,5);
      if (look==='academy') band(gold,4,crown-30,3,8);
      const handY = pose==='swing_windup' ? crown-12 : seated ? belt+12 : belt+11;
      const reach = pose==='cast' || pose==='swing_strike' ? 33 : 18;
      facet(trim,[2,crown-32],[9,crown-31],[reach,handY+4],[reach,handY-2],[7,handY-4]);
      band(skin,reach-1,handY+4,7,5);
      if (seated) {
        facet(blue,[9,handY+7],[19,handY+4],[31,handY+9],[31,handY-4],[19,handY-9],[9,handY-6]);
        band(gold,19,handY+3,1,10);
      }
      if (pose==='swing_windup') facet(wood,[17,handY],[-19,crown+7],[-21,crown+12],[-16,crown+11],[22,handY+1]);
      if (pose==='swing_strike') facet(wood,[31,handY+3],[54,handY-5],[56,handY-9],[31,handY-1]);
    });
  }

  function cacheFor(look, bank) {
    const key = look + (bank ? '/bank' : '/fallback');
    let entry = spriteCache.get(key);
    if (!entry || entry.bank !== bank) {
      entry = { bank, frames: Object.create(null) };
      spriteCache.set(key, entry);
    }
    return entry;
  }

  function sky(c) {
    const skyColor = c.createLinearGradient(0,0,0,125);
    skyColor.addColorStop(0,'#a6d7ee');
    skyColor.addColorStop(1,'#fff1d2');
    rect(c,0,0,320,180,skyColor);
    poly(c,'#fff0bb',[[225,15],[233,15],[238,19],[240,24],[238,30],[234,33],[224,33],[219,29],[218,23],[220,18]]);
    for (const [x,y,w] of [[6,24,56],[42,20,22],[123,36,49],[148,32,23],[252,42,54]]) {
      rect(c,x,y,w,2,'#f3f8ed');
      rect(c,x+5,y-2,round(w*.54),2,'#f9faf1');
    }
    poly(c,'#b4d4db',[[0,93],[39,69],[56,79],[98,39],[137,78],[154,68],[184,86],[253,47],[289,78],[320,61],[320,139],[0,139]]);
    poly(c,'#eef4ed',[[70,66],[98,39],[120,61],[108,55],[104,56],[97,49],[88,59],[83,58]]);
    poly(c,'#deece7',[[225,64],[253,47],[271,63],[257,56],[252,58],[249,54],[239,61]]);
    poly(c,'#8ebdb9',[[0,101],[44,89],[81,97],[146,72],[196,95],[242,86],[288,95],[320,85],[320,130],[0,130]]);
    rect(c,0,106,320,29,'#c6e6da');
    for (let i=0;i<47;i++) rect(c,(i*71)%320,108+(i*7)%19,3+(i*3)%21,1,'#e7f3e2');
  }

  function tree(c,x,y,size) {
    rect(c,x-2,y-size,4,size,'#839787');
    rect(c,x,y-size,1,size,lightWood);
    for (let i=0;i<3;i++) {
      const tip = y-size*2+i*round(size*.33);
      const half = round(size*(.51+.19*i));
      poly(c,'#72a399',[[x,tip],[x+half,tip+size],[x+4,tip+size-3],[x-2,tip+size+1],[x-half,tip+size]]);
      poly(c,'#a0c9ad',[[x,tip],[x-2,tip+size-6],[x-half,tip+size]]);
    }
  }

  function room(c,night,salon) {
    const wall = night?'#c4c7db':salon?'#efe0cd':'#ddeae7';
    rect(c,0,0,320,180,wall);
    for (const x of [20,145,264]) {
      poly(c,'#a1adb4',[[x-3,99],[x-3,32],[x+4,21],[x+15,15],[x+27,21],[x+34,32],[x+34,99]]);
      poly(c,night?'#8296be':'#a7d6e9',[[x,96],[x,33],[x+6,23],[x+15,19],[x+25,24],[x+31,33],[x+31,96]]);
      poly(c,night?'#a9b6d3':'#c3dfce',[[x,79],[x+17,65],[x+31,72],[x+31,96],[x,96]]);
      for (const y of [38,68]) rect(c,x,y,31,1,white);
      rect(c,x+15,19,2,78,white);
      rect(c,x-6,98,43,3,'#fff9e9');
      rect(c,x-4,101,39,1,'#b3b9ad');
      if (night) for (let i=0;i<5;i++) rect(c,x+4+i*5,34+(i*11)%26,1,1,white);
      if (salon) {
        poly(c,'#98b3c0',[[x-5,17],[x+7,17],[x+2,51],[x-4,64],[x,93],[x-7,95]]);
        rect(c,x-6,62,7,2,gold);
      }
    }
    rect(c,0,105,320,25,'#beccc5');
    rect(c,0,105,320,2,white);
    for (let x=4;x<320;x+=41) {
      rect(c,x,110,35,15,wall);
      rect(c,x+2,112,31,1,white);
    }
    rect(c,0,130,320,50,night?'#d3c9be':'#e5d4bb');
    for (let y=135;y<180;y+=12) {
      rect(c,0,y,320,1,'#cabca8');
      for (let x=y%35;x<320;x+=66) rect(c,x,y+1,1,11,'#d0bfaa');
    }
    rect(c,36,151,248,16,salon?'#be9493':'#95b7c9');
    for (const y of [153,164]) rect(c,39,y,242,1,'#f3e8ce');
  }

  function set(c,kind) {
    if (['study','night','salon'].includes(kind)) return room(c,kind==='night',kind==='salon');
    sky(c);
    if (kind==='terrace') {
      for (let x=4;x<320;x+=25) {
        poly(c,'#bac9c2',[[x,102],[x+9,102],[x+7,109],[x+6,118],[x+9,126],[x,126],[x+3,117],[x+2,109]]);
        rect(c,x+3,105,1,17,'#f9f5e3');
      }
      rect(c,0,98,320,5,'#f2efdd');
      rect(c,0,99,320,1,white);
      rect(c,0,126,320,54,'#e2e5da');
      for (const y of [136,150,168]) {
        rect(c,0,y,320,1,'#c7d2ca');
        for (let x=y%47;x<320;x+=53) rect(c,x,y+1,1,10,'#ced7ce');
      }
      return;
    }
    rect(c,0,125,320,55,'#bad7aa');
    poly(c,'#e1d4ae',[[0,146],[157,130],[320,126],[320,141],[127,153],[0,174]]);
    for (let i=0;i<99;i++) {
      const x=(i*83)%319,y=127+(i*19)%52;
      rect(c,x,y,2,1,'#93b89a');
      if (i%4===0) {
        rect(c,x+1,y-2,1,2,'#759990');
        rect(c,x,y-3,3,1,white);
      }
    }
    if (kind==='village') {
      for (const x of [6,238]) {
        rect(c,x,86,59,41,'#f4e5c9');
        poly(c,'#a9776a',[[x-6,88],[x+16,62],[x+42,62],[x+66,88]]);
        for (let y=71;y<88;y+=5) rect(c,x+round((86-y)*.8),y,60-round((86-y)*1.6),1,'#c99580');
        rect(c,x+26,98,14,29,wood);
        rect(c,x+29,101,9,24,'#b99071');
        rect(c,x+5,95,11,14,'#8ebbc7');
        rect(c,x+10,95,1,14,white);
        rect(c,x+5,100,11,1,white);
      }
    } else {
      tree(c,16,124,kind==='wild'?26:18);
      tree(c,298,124,kind==='wild'?30:22);
      if (kind==='wild') { tree(c,38,122,15); tree(c,269,123,18); }
    }
  }

  function desk(c,x,y,w,leg) {
    rect(c,x,y,w,2,'#f0cea0');
    rect(c,x+1,y+2,w-2,4,wood);
    rect(c,x+3,y+3,w-6,1,'#bb8966');
    for (const lx of [x+4,x+w-9]) {
      poly(c,wood,[[lx,y+5],[lx+5,y+5],[lx+4,y+leg],[lx+1,y+leg]]);
      rect(c,lx+1,y+7,1,leg-9,lightWood);
    }
  }

  function backdrop(id,kind) {
    if (backdrops.has(id)) return backdrops.get(id);
    const canvas = surface(320,180,c => {
      set(c,kind);
      switch(id) {
        case 'lecture':
          rect(c,184,23,113,58,wood);
          rect(c,187,26,107,52,'#507d7c');
          poly(c,'#d9ead7',[[198,62],[217,35],[236,62]]);
          poly(c,'#507d7c',[[201,60],[217,38],[233,60]]);
          for (let i=0;i<4;i++) rect(c,246,36+i*7,31-(i*7)%16,1,'#d9ead7');
          rect(c,180,81,121,3,lightWood);
          rect(c,264,79,8,2,white);
          // Share desk and chair with the other study scenes.
        case 'read':
        case 'cram':
          desk(c,101,120,41,29);
          rect(c,101,96,3,25,wood);
          desk(c,156,104,83,45);
          for (let i=0;i<(id==='cram'?5:2);i++) {
            const x=198+i%2*3, y=100-i*4;
            rect(c,x,y,30,4,i%2?wood:'#6888a2');
            rect(c,x+2,y+1,27,2,'#f7eed9');
            rect(c,x+4,y+2,20,1,'#e2d5b9');
          }
          break;
        case 'tea_party':
          desk(c,164,105,84,44);
          poly(c,'#fff9e8',[[161,104],[251,104],[251,114],[239,111],[227,117],[212,111],[198,116],[183,111],[161,114]]);
          poly(c,'#b3d9dd',[[197,102],[193,96],[196,89],[203,85],[213,86],[219,92],[217,99],[213,103]]);
          poly(c,white,[[195,90],[200,87],[207,86],[204,91],[198,94],[198,99],[195,96]]);
          poly(c,'#88b6c2',[[194,96],[186,89],[185,86],[189,87],[196,91]]);
          rect(c,217,89,5,2,gold);
          rect(c,222,91,2,6,gold);
          rect(c,217,97,6,1,gold);
          rect(c,200,85,13,1,gold);
          rect(c,205,82,3,3,gold);
          for (const x of [172,230]) {
            rect(c,x-2,103,15,1,'#9ebdc3');
            poly(c,white,[[x,96],[x+10,96],[x+8,103],[x+3,103]]);
            rect(c,x+1,96,8,1,wood);
            rect(c,x+10,98,3,1,gold);
            rect(c,x+11,99,2,2,gold);
          }
          break;
        case 'family':
          for (const [x,h,cloth] of [[207,84,'#86a4ab'],[250,99,'#788da6']]) {
            const y=148-h;
            poly(c,'#aab5c0',[[x-10,y+8],[x-4,y],[x+5,y],[x+11,y+9],[x+9,y+28],[x-8,y+26]]);
            poly(c,'#f2d5c0',[[x-8,y+8],[x,y+9],[x+4,y+7],[x+6,y+18],[x-2,y+23],[x-8,y+18]]);
            rect(c,x-7,y+12,3,1,navy);
            poly(c,cloth,[[x-5,y+22],[x+7,y+21],[x+11,y+36],[x+10,116],[x+18,145],[x-17,145],[x-8,114]]);
            rect(c,x-7,112,17,2,gold);
            poly(c,white,[[x-5,y+22],[x+7,y+21],[x+2,y+30]]);
          }
          break;
        case 'sword':
          rect(c,221,82,7,64,wood);
          rect(c,223,88,1,54,lightWood);
          desk(c,204,145,39,5);
          poly(c,lightWood,[[208,81],[215,76],[228,76],[235,82],[235,93],[230,99],[214,99],[208,94]]);
          for (let y=83;y<96;y+=3) rect(c,210,y,23,1,'#bc8f65');
          rect(c,199,101,48,5,wood);
          rect(c,201,101,44,1,lightWood);
          break;
        case 'footwork':
          for(let i=0;i<7;i++) {
            const x=55+i*34, y=149-(i%2)*4;
            poly(c,'#82a9b9',[[x,y+1],[x+5,y-2],[x+14,y-2],[x+18,y],[x+13,y+2],[x+2,y+3]]);
            rect(c,x+4,y,10,1,white);
          }
          break;
        case 'etiquette':
          rect(c,78,145,162,12,'#b48696');
          for(const y of [146,154]) rect(c,78,y,162,1,gold);
          for(const x of [77,239]) {
            rect(c,x,105,2,40,lightWood);
            rect(c,x-5,104,12,2,gold);
            rect(c,x-5,144,12,2,wood);
            rect(c,x-1,94,4,10,white);
            rect(c,x,91,2,3,gold);
          }
          break;
        case 'rest':
        case 'meditate':
          rect(c,84,146,143,7,id==='rest'?'#cdaaad':'#8fb8b1');
          for(const y of [147,151]) rect(c,87,y,137,1,'#faf1dc');
          for(let x=85;x<227;x+=4) rect(c,x,153,1,2,white);
          break;
      }
    });
    backdrops.set(id,canvas);
    return canvas;
  }

  // All moving scenery is stamped from these small pixel tiles.
  function makeTiles() {
    if (tiles.size) return;
    function tile(name,w,h,paint) { tiles.set(name,surface(w,h,paint)); }
    for (const [name,base,light] of [['crystal','#548ecb','#c2f5fa'],['amber','#cc9553','#fff2ad']]) {
      tile(name,23,43,c => {
        poly(c,base,[[12,0],[22,12],[20,26],[9,43],[2,31],[0,15]]);
        poly(c,light,[[12,2],[14,13],[9,38],[4,29],[2,15]]);
        poly(c,white,[[12,2],[20,12],[15,12]]);
        poly(c,'#eefcff',[[3,15],[12,5],[7,14]]);
        rect(c,13,14,1,7,white);
      });
    }
    for (const [name,color] of [['glint',white],['gold',gold],['blue',ice]]) {
      tile(name,13,15,c => {
        rect(c,6,0,1,15,color);
        rect(c,0,7,13,1,color);
        poly(c,color,[[6,3],[8,6],[11,7],[8,9],[6,12],[5,9],[2,7],[5,6]]);
        rect(c,6,6,1,3,white);
      });
    }
    tile('water',30,30,c => {
      poly(c,'#508fc3',[[8,1],[18,0],[25,4],[29,11],[29,18],[25,25],[19,29],[10,29],[3,24],[0,16],[1,9]]);
      poly(c,'#80d5e8',[[8,3],[17,2],[24,6],[27,13],[25,20],[18,25],[10,25],[4,19],[3,10]]);
      poly(c,'#b5f0f2',[[4,11],[8,5],[16,3],[20,4],[12,6],[7,12]]);
      rect(c,8,7,5,2,white);
      rect(c,6,10,2,2,white);
      rect(c,19,23,4,1,white);
    });
    tile('ring',79,23,c => {
      for(let x=0;x<77;x++) {
        const dy=round(9*Math.sqrt(Math.max(0,1-((x-38)/38)**2)));
        rect(c,x+1,11-dy,1,1,white);
        rect(c,x+1,11+dy,1,1,'#69b4c6');
        if(x%11===0) rect(c,x,10+dy,3,1,gold);
      }
    });
    tile('slash',55,69,c => {
      poly(c,gold,[[0,0],[23,8],[40,21],[51,39],[55,66],[47,45],[37,29],[19,12]]);
      poly(c,white,[[10,4],[28,10],[44,24],[52,40],[54,58],[48,40],[35,23]]);
      poly(c,'#e5f8ff',[[2,7],[17,14],[29,24],[21,20]]);
    });
    tile('drop',7,13,c => {
      poly(c,'#55a5cd',[[4,0],[7,7],[6,11],[4,13],[1,12],[0,8]]);
      rect(c,2,7,1,3,white);
    });
    tile('leaf',13,8,c => {
      poly(c,'#78a894',[[0,7],[3,2],[9,0],[13,0],[10,5],[5,7]]);
      poly(c,'#c1d99b',[[1,7],[9,2],[6,5]]);
    });
    tile('trail',26,7,c => {
      rect(c,8,0,18,1,white);
      rect(c,3,3,17,1,'#a3d4dd');
      rect(c,0,6,9,1,white);
    });
    tile('hare',33,29,c => {
      poly(c,'#9db9c8',[[18,14],[16,4],[18,1],[21,3],[23,12],[24,13],[26,2],[29,0],[29,8],[27,14],[32,17],[31,21],[26,22],[22,27],[16,28],[13,26],[7,28],[2,26],[4,20],[8,14],[15,12]]);
      rect(c,19,4,1,6,'#efcad0');
      rect(c,27,3,1,5,'#efd0d4');
      rect(c,26,15,2,2,navy);
      rect(c,26,15,1,1,white);
      rect(c,1,19,5,4,white);
    });
    tile('page',15,15,c => {
      poly(c,'#fff9e9',[[0,4],[10,0],[15,10],[5,15]]);
      for(let i=0;i<3;i++) rect(c,4+i,5+i*2,5,1,'#b3c3ca');
    });
    tile('lamp',25,37,c => {
      rect(c,11,16,3,17,wood);
      rect(c,12,17,1,15,gold);
      poly(c,wood,[[11,31],[15,31],[18,34],[22,35],[22,37],[3,37],[3,35],[8,34]]);
      poly(c,'#eabe78',[[6,2],[18,2],[25,17],[0,17]]);
      poly(c,'#ffe6a3',[[8,3],[13,3],[12,16],[3,16]]);
      rect(c,1,17,23,1,gold);
      rect(c,6,2,13,1,white);
    });
    tile('steam',9,17,c => {
      for(let i=0;i<17;i++) rect(c,4+round(2*Math.sin(i*.38)),i,1,1,white);
    });
    tile('heart',17,15,c => {
      poly(c,'#d2858b',[[0,4],[2,1],[5,0],[8,3],[12,0],[15,1],[17,4],[16,8],[8,15],[1,8]]);
      rect(c,3,3,3,1,'#f9d7c9');
    });
    tile('sleep',11,9,c => {
      rect(c,0,0,11,1,navy);
      for(let i=1;i<8;i++) rect(c,10-i,i,2,1,navy);
      rect(c,2,8,9,1,navy);
    });
    tile('parcel',22,19,c => {
      poly(c,wood,[[0,4],[15,0],[22,3],[22,15],[7,19],[0,15]]);
      poly(c,lightWood,[[1,4],[15,1],[21,3],[7,7]]);
      rect(c,7,7,1,11,'#e8c398');
      poly(c,'#f3dfac',[[10,2],[13,1],[18,4],[18,16],[16,17],[16,5]]);
    });
    tile('arrow',17,23,c => {
      poly(c,gold,[[8,0],[17,10],[12,10],[12,22],[5,22],[5,10],[0,10]]);
      rect(c,7,10,1,9,white);
    });
    tile('wall',55,86,c => {
      poly(c,'#75a7cb',[[0,82],[3,27],[14,6],[24,17],[36,0],[50,16],[55,86]]);
      poly(c,'#cceff2',[[3,77],[5,27],[14,9],[20,23],[13,75]]);
      poly(c,'#a1d7e5',[[20,81],[26,20],[36,3],[45,18],[33,76]]);
      poly(c,white,[[26,22],[36,4],[34,17]]);
      rect(c,7,78,38,1,white);
    });
    tile('crack',27,47,c => poly(c,'#4e81a2',[[16,0],[12,15],[20,20],[10,30],[16,35],[7,47],[12,36],[6,30],[16,20],[9,16]]));
    tile('beam',37,150,c => {
      poly(c,'rgba(228,254,255,.49)',[[0,0],[37,0],[24,150],[14,150]]);
      poly(c,'rgba(255,250,206,.72)',[[14,0],[22,0],[19,150],[17,150]]);
    });
    tile('shadow',53,9,c => {
      poly(c,'rgba(75,103,117,.18)',[[0,4],[8,1],[22,0],[39,1],[50,3],[53,5],[47,7],[31,9],[13,8],[3,6]]);
    });
  }

  function renderer(canvas, id, scene, tier, look) {
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    makeTiles();
    const background = backdrop(id, scene[1]);
    const power = tier + 1;
    const height = costumes[look][0];
    const ground = 148;
    const palmY = ground - round(height * .55);
    const reach = round(height * .36);
    const cycle = tau * (1 + power * .5);
    let sprites;

    function stamp(name,x,y,scale=1) {
      const img = tiles.get(name);
      c.drawImage(img,round(x),round(y),Math.max(1,round(img.width*scale)),Math.max(1,round(img.height*scale)));
    }
    function frameFor(pose) {
      if (!sprites.frames[pose]) {
        sprites.frames[pose] = (sprites.bank && decode(sprites.bank, pose)) || fallback(look, pose);
      }
      return sprites.frames[pose];
    }
    function actor(pose,x,y=ground) {
      stamp('shadow',x-26,ground-4);
      c.drawImage(frameFor(pose),round(x)-64,round(y)-124);
    }
    function sparks(name,x,y,t,spread,count) {
      for (let i=0;i<count;i++) {
        const rise=(t+i/count)%1;
        stamp(name,x+Math.sin(i*2.4+rise*2)*spread,y-rise*(30+power*8),.3+.55*Math.sin(rise*Math.PI));
      }
    }
    function orbit(name,x,y,t,radius) {
      for(let i=0;i<power+2;i++) {
        const angle=t*cycle+i*tau/(power+2);
        stamp(name,x+radius*Math.cos(angle),y+radius*.36*Math.sin(angle),.55);
      }
    }
    function stride(t,x,lift=0) {
      const beat=Math.floor(t*(6+power*2));
      actor(beat%2?'run_b':'run_a',x,ground-(beat%2)*2-lift);
    }
    function draw(t) {
      c.drawImage(background,0,0);
      const wave=Math.sin(t*cycle), bob=round(wave*3);
      switch(id) {
        case 'meditate':
          stamp('ring',111,120+bob,1+power*.09);
          sparks('blue',153,123,t*.65,46,2+power);
          actor('lie',156,146);
          break;
        case 'shape': {
          const palm=132+reach;
          actor('cast',132);
          stamp(t<.48?'water':'crystal',palm+4,palmY-26+bob,.83+power*.12);
          orbit('glint',palm+15,palmY-9,t,21+power);
          break;
        }
        case 'control': {
          const palm=133+reach;
          actor('cast',133+(wave>.65?2:0));
          orbit('water',palm+18,palmY-11,t,19+power*3);
          stamp('ring',palm-13,palmY+7,.9);
          stamp('drop',108,ground-height+12+(t*26)%13,.85);
          break;
        }
        case 'run': {
          const x=62+t*(118+power*14);
          stride(t,x);
          stamp('trail',x-48,134);
          for(let i=0;i<power;i++) stamp('leaf',x-43-i*15,134+Math.sin(t*cycle+i)*8,.76);
          break;
        }
        case 'sword': {
          const phase=(t*(tier===2?2:1))%1;
          const hit=phase>=.42 && phase<.88;
          if(hit) {
            stamp('slash',183+phase*7,palmY-33,.8+power*.09);
            sparks('gold',221,104,phase,10+power*2,2+power);
          }
          actor(hit?'swing_strike':'swing_windup',hit?174:154);
          break;
        }
        case 'footwork': {
          const step=t*(3+power);
          const x=62+34*(Math.floor(step)+Math.min(1,(step%1)*1.4));
          stamp('ring',x-27,138,.72);
          actor(Math.floor(step*2)%2?'run_a':'run_b',x,147-5*Math.sin((step%1)*Math.PI));
          stamp('trail',x-49,124);
          break;
        }
        case 'field': {
          const leap=Math.max(0,Math.sin(t*tau-.8));
          const x=69+t*128;
          sparks('leaf',x-9,148,t,24,2+power);
          stride(t,x,leap*(9+power));
          stamp('hare',x+47,120-Math.abs(wave)*(6+power));
          break;
        }
        case 'read':
          actor('sit_read',123);
          stamp('page',153+wave*7,98-Math.abs(wave)*11,.85);
          sparks('gold',165,108,t*.7,13,1+power);
          break;
        case 'lecture':
          actor('sit_read',123);
          stamp('glint',201+t*71,48+bob,.6+power*.12);
          stamp('page',157,91,.85);
          break;
        case 'cram':
          actor('sit_read',123);
          stamp('lamp',166,67);
          stamp('gold',174,76,.6+.2*wave);
          for(let i=0;i<power;i++) {
            const turn=(t*2+i/power)%1;
            stamp('page',143+turn*23,97-Math.sin(turn*Math.PI)*13,.75);
          }
          break;
        case 'etiquette':
          actor(t>.25 && t<.84?'curtsy':'stand',158);
          orbit('gold',153,134,t*.6,35+power*5);
          break;
        case 'tea_party':
          actor('stand',124);
          for(let i=0;i<power+1;i++) {
            const rise=(t+i/(power+1))%1;
            stamp('steam',175+Math.sin(rise*tau)*4+i%2*58,91-rise*20,.66);
          }
          break;
        case 'family':
          actor('stand',128+Math.min(1,t*2)*13);
          sparks('heart',184,84,t*.7,14+power*2,power+1);
          break;
        case 'rest':
          stamp('beam',103,0,1+power*.11);
          for(let i=0;i<power+1;i++) {
            const drift=(t+i/(power+1))%1;
            stamp('sleep',155-height*.38-drift*20,140-height*.26-drift*25,.68+drift*.5);
          }
          actor('lie',156,146);
          break;
        case 'errand': {
          const x=65+t*(118+power*10);
          stride(t,x);
          stamp('parcel',x+round(height*.11),palmY+6+bob,.8+power*.09);
          stamp('trail',x-41,135,.8);
          break;
        }
        case 'level_up':
          for(let i=0;i<1+power;i++) {
            const rise=(t+i/(1+power))%1;
            stamp('arrow',109+i*28,125-rise*64,.75);
          }
          actor(t<.3?'stand':'cast',157);
          stamp('ring',110,137,1.18);
          break;
        case 'bottleneck': {
          const push=Math.max(0,wave);
          actor('cast',144+round(push*5));
          stamp('wall',205+round(push*2),62);
          if(t>.2) stamp('crack',216+round(push*2),82,Math.min(1,.52+t*.6));
          stamp('water',145+reach+push*12,palmY-6,.62+power*.08);
          sparks('blue',201,108,t,7,1+power);
          break;
        }
        case 'breakthrough': {
          const burst=Math.min(1,Math.max(0,(t-.22)*3));
          for(let i=0;i<2+power;i++) {
            const x=157+(i-(1+power)/2)*(19+burst*12);
            stamp('beam',x-13,-6,.65+burst*.64);
          }
          stamp('ring',94,132,1.6);
          const pose=t<.22?'stand':'cast';
          const feetY=round(ground-burst*7);
          const stature=crownToFeet.get(frameFor(pose)) || height;
          const waistY=feetY-stature*.46;
          sparks('gold',158,130,t,69,4+power*2);
          for (const front of [false,true]) {
            if (front) actor(pose,159,feetY);
            for(let i=0;i<4+power;i++) {
              const angle=t*tau*.55+i*tau/(4+power);
              const depth=Math.sin(angle);
              if ((depth>=0)!==front) continue;
              // stamp() anchors the top edge: the entire near shard clears the head.
              const y=waistY+depth*(front?stature*.12:28);
              stamp(i%3?'crystal':'amber',153+Math.cos(angle)*(36+burst*32),y,.47+burst*.25);
            }
          }
          break;
        }
        default:
          stamp('glint',148,66,1.5+Math.abs(wave)*.9);
          orbit('gold',158,78,t,26+power*4);
      }
    }
    function useBank(bank) { sprites = cacheFor(look, bank); }
    useBank((g.RAISING_PIXEL_SPRITES || {})[look] || null);
    return { draw, useBank };
  }

  function element(tag, className, text) {
    const el = doc.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function skip() {
    if (active) active.finish();
  }

  function play(actionId, opts = {}) {
    skip();
    if (!isEnabled()) return Promise.resolve();
    const scene = scenes.get(actionId) || generic;
    const known = scene !== generic;
    const id = known ? actionId : 'generic';
    const tier = Math.max(0, tiers.indexOf(opts.tier));
    const look = lookFor(opts.age);
    const duration = known ? [900,1400,2000][tier] + (id==='breakthrough' ? [150,350,600][tier] : 0) : 760;
    const reduced = g.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = element('div','raising-anim-overlay');
    const card = element('section','raising-anim-card');
    card.setAttribute('role','dialog');
    card.setAttribute('aria-modal','true');
    card.setAttribute('aria-label',scene[0]);
    const header = element('div','raising-anim-heading');
    header.append(element('strong','raising-anim-name',scene[0]));
    if (known) header.append(element('span','raising-anim-tier',['小幅','中幅','大幅'][tier]));
    const canvas = element('canvas','raising-anim-canvas');
    canvas.width = 320;
    canvas.height = 180;
    canvas.setAttribute('aria-hidden','true');
    const numbers = element('div','raising-anim-gains');
    let count = 0;
    for (const [key,label] of gainsOrder) {
      const value = opts.gains && opts.gains[key];
      if (!Number.isFinite(value) || value === 0) continue;
      const gain = element('span','raising-anim-gain',label+' '+(value>0?'+':'')+value.toFixed(1));
      const revealStart = duration - Math.min(740, duration * .53);
      gain.style.setProperty('--gain-delay',round(revealStart + count * 45)+'ms');
      numbers.append(gain);
      count++;
    }
    const close = element('button','raising-anim-skip','跳过');
    close.type = 'button';
    const footer = element('div','raising-anim-footer');
    footer.append(numbers, close);
    card.append(header,canvas,footer);
    overlay.append(card);

    const previousFocus = doc.activeElement;
    const painter = renderer(canvas,id,scene,tier,look);
    painter.draw(reduced ? .62 : 0);
    return new Promise(resolve => {
      let raf = 0, timer = 0;
      function finish() {
        if (active !== session) return;
        active = null;
        g.cancelAnimationFrame(raf);
        g.clearTimeout(timer);
        g.removeEventListener('keydown',onKey,true);
        overlay.removeEventListener('click',onClick);
        const restoreFocus = overlay.contains(doc.activeElement);
        overlay.remove();
        if (restoreFocus && previousFocus && previousFocus.isConnected && previousFocus.focus) {
          previousFocus.focus({preventScroll:true});
        }
        resolve();
      }
      function onClick(event) {
        event.stopPropagation();
        finish();
      }
      function onKey(event) {
        if (event.key === 'Tab') {
          event.preventDefault();
          close.focus({preventScroll:true});
          return;
        }
        if ([' ', 'Space', 'Spacebar', 'Enter', 'Escape', 'Esc'].includes(event.key) || event.code === 'Space') {
          event.preventDefault();
          event.stopImmediatePropagation();
          finish();
        }
      }
      const session = { finish };
      active = session;
      (opts.mount || doc.body).append(overlay);
      g.addEventListener('keydown',onKey,true);
      overlay.addEventListener('click',onClick);
      close.focus({preventScroll:true});
      if (active !== session) return;
      const start = g.performance.now();
      function frame(now) {
        if (active !== session) return;
        const t = (now-start)/duration;
        if (t >= 1) { finish(); return; }
        painter.draw(Math.max(0,t));
        raf = g.requestAnimationFrame(frame);
      }
      timer = g.setTimeout(finish,duration);
      if (!reduced) raf = g.requestAnimationFrame(frame);
      if (known && !(g.RAISING_PIXEL_SPRITES || {})[look]) {
        loadLook(look).then(bank => {
          // Keep a reduced-motion vignette on exactly the frame it opened with.
          if (bank && active === session) {
            painter.useBank(bank);
            if (reduced) painter.draw(.62);
          }
        });
      }
    });
  }

  g.RaisingPixelAnim = { play, skip, isEnabled, setEnabled };
})(window, document);
