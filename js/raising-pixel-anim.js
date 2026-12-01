/* Offline raising vignettes. Native 320 x 180 scenery, with feet registered at y=148. */
(function (g, doc) {
  'use strict';

  const script = doc.currentScript;
  const assetRoot = script && script.src ? new URL('../assets/raising-anim/', script.src) : null;
  const propRoot = assetRoot && new URL('props/', assetRoot);
  const prefKey = 'ojousama_raising_anim';
  const backgroundKey = 'ojousama_raising_anim_bg';
  const backgroundFiles = new Map([['pixel', 'raising-anim-bg-pixel.js']]);
  const providerLoads = new Map();
  const failedProviders = new Set();
  // Tiny pixel canvases are read back for sprite bounds; keep their backing stores CPU-side.
  const pixelContext = { willReadFrequently: true };
  const alphabet = '.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&()_+-=<>?[]{}|~';
  const attempted = new Map();
  const spriteCache = new Map();
  const crownToFeet = new WeakMap();
  const tiles = new Map();
  const backdrops = new Map();
  const propLayers = new Map();
  const propImages = new Map();
  const propLoads = new Map();
  const familyFallbacks = new Map();
  const frameBounds = new WeakMap();
  let propManifestLoad, propRevision = 0;
  const blue = '#1658eb', white = '#fffdf4', gold = '#e8bd72';
  const navy = '#344f79', wood = '#976c57', lightWood = '#dfb787';
  const tau = Math.PI * 2;
  const round = Math.round;
  const tiers = ['small', 'medium', 'large'];
  const runPoses = ['run_1', 'run_2', 'run_3', 'run_4', 'run_5', 'run_6'];
  const legacyRunPoses = ['run_a', 'run_b'];
  const runFrameMs = 1000 / 11;
  const extraProps = new Map([['cram', ['lamp']], ['errand', ['parcel']], ['field', ['hare_1', 'hare_2']]]);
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
    lecture: ['学院课堂', 'classroom'],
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
  const sceneIds = new Set([...scenes.values()].map(([,sceneId]) => sceneId));
  sceneIds.add('bedroom');
  const skipDelayMs = 350;
  const assetWaitMs = 400;
  const generic = ['成长收获', 'terrace'];
  let enabledInMemory = true;
  let storageWriteFailed = false;
  let backgroundInMemory = 'pixel';
  let backgroundWriteFailed = false;
  let active = null;
  let queuedPreload, preloadedAdjacentLook = false;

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

  function validBackground(id) {
    return id === 'classic' || backgroundFiles.has(id);
  }

  function getBackground() {
    if (!backgroundWriteFailed) {
      try {
        const id = g.localStorage.getItem(backgroundKey);
        return validBackground(id) ? id : 'pixel';
      } catch (_) { /* Storage is optional in offline/private windows. */ }
    }
    return backgroundInMemory;
  }

  function setBackground(id) {
    if (!validBackground(id)) return;
    backgroundInMemory = id;
    try {
      g.localStorage.setItem(backgroundKey, id);
      backgroundWriteFailed = false;
    } catch (_) { backgroundWriteFailed = true; }
  }

  function loadProvider(id) {
    const read = () => (g.RaisingAnimBackgrounds || {})[id];
    const registered = read();
    if (registered) return Promise.resolve(registered);
    if (!script || !script.src) return Promise.resolve(null);
    if (!providerLoads.has(id)) {
      const url = new URL(backgroundFiles.get(id), script.src).href;
      const loaded = new Promise((resolve, reject) => {
        const tag = doc.createElement('script');
        tag.src = url;
        tag.onload = () => { tag.remove(); resolve(); };
        tag.onerror = () => { tag.remove(); reject(); };
        doc.head.append(tag);
      });
      providerLoads.set(id, loaded.then(read));
    }
    return providerLoads.get(id);
  }

  async function prepareBackground(background) {
    const { id, sceneId } = background;
    if (id === 'classic' || failedProviders.has(id)) return;
    const provider = await loadProvider(id);
    if (!provider || typeof provider.ready !== 'function' || typeof provider.draw !== 'function') return;
    await provider.ready(sceneId);
    if (!failedProviders.has(id)) background.provider = provider;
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

  function preloadOnIdle(age, fallbackLook) {
    if (queuedPreload) {
      queuedPreload = { age, fallbackLook };
      return;
    }
    queuedPreload = { age, fallbackLook };
    const preload = () => {
      const currentAge = queuedPreload.age ?? g.S?.ageY;
      const nextLook = Number.isFinite(currentAge) ? lookFor(currentAge) : queuedPreload.fallbackLook;
      queuedPreload = null;
      if (nextLook) loadLook(nextLook);
      if (Number.isFinite(currentAge) && currentAge < 12) prepareProps('family', nextLook);
      else loadPropManifest();
    };
    if (typeof g.requestIdleCallback === 'function') g.requestIdleCallback(preload);
    else g.setTimeout(preload, 0);
  }

  function loadPropManifest() {
    if (g.RAISING_PROPS) return Promise.resolve(g.RAISING_PROPS);
    if (!propRoot) return Promise.resolve(null);
    if (!propManifestLoad) {
      propManifestLoad = new Promise(resolve => {
        const tag = doc.createElement('script');
        tag.src = new URL('props.js', propRoot).href;
        tag.onload = tag.onerror = () => {
          tag.remove();
          resolve(g.RAISING_PROPS);
        };
        doc.head.append(tag);
      });
    }
    return propManifestLoad;
  }

  function loadProp(name, entry) {
    if (!entry || typeof entry.file !== 'string' || !/^[\w-]+\.png$/.test(entry.file) ||
        !Array.isArray(entry.anchor) || entry.anchor.length !== 2 || !entry.anchor.every(Number.isFinite)) return;
    if (propLoads.has(name)) return propLoads.get(name);
    const loaded = new Promise(resolve => {
      const image = new g.Image();
      image.onload = () => {
        if (image.naturalWidth === entry.w && image.naturalHeight === entry.h) {
          propImages.set(name, { image, anchor: entry.anchor, top: entry.top });
          propRevision++;
          active?.refresh?.();
        }
        resolve();
      };
      image.onerror = () => resolve();
      image.src = new URL(entry.file, propRoot).href;
    });
    propLoads.set(name, loaded);
    return loaded;
  }

  function familyMembers(look) {
    const parents = ['family_claude', 'family_sophia'];
    return look === 'toddler'
      ? [...parents, 'family_beatrice_child']
      : [...parents, 'family_beatrice_young', 'family_alice_child'];
  }

  const familyLegacyProps = { family_claude: 'father', family_sophia: 'mother' };

  function prepareProps(id, look, bedroom) {
    if (!propRoot) return;
    const names = new Set((propPlacements.get(id) || []).map(([name]) => name));
    for (const name of extraProps.get(id) || []) names.add(name);
    if (id === 'family') for (const name of familyMembers(look)) names.add(name);
    if (!names.size) return;
    return loadPropManifest().then(manifest => {
      if (!manifest) return;
      if (bedroom) {
        names.add('sleep_' + look);
        const bed = manifest.bed;
        if (bed && Number.isFinite(bed.top) && bed.top >= 0 && bed.top < bed.h &&
            manifest.bed_quilt?.overlay === true) {
          names.add('bed');
          names.add('bed_quilt');
        }
      }
      return Promise.allSettled(Array.from(names, name => {
        const loading = loadProp(name, manifest[name]);
        const legacy = familyLegacyProps[name];
        return legacy ? Promise.resolve(loading).then(() => {
          if (!propImages.has(name)) return loadProp(legacy, manifest[legacy]);
        }) : loading;
      }));
    });
  }

  function drawProp(c, name, x, y) {
    const prop = propImages.get(name);
    if (!prop) return false;
    c.drawImage(prop.image, round(x - prop.anchor[0]), round(y - prop.anchor[1]));
    return true;
  }

  function surface(w, h, paint) {
    const canvas = doc.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d', pixelContext);
    c.imageSmoothingEnabled = false;
    if (paint) paint(c);
    return canvas;
  }

  function opaqueBounds({data, width, height}, fromY = 0) {
    let left = width, top = height, right = 0, bottom = 0;
    for (let y = fromY; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!data[(y * width + x) * 4 + 3]) continue;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = y + 1;
      }
    }
    return { left, top, right, bottom };
  }

  function boundsFor(image) {
    if (!frameBounds.has(image)) {
      const canvas = image instanceof g.Image
        ? surface(image.width,image.height,c => c.drawImage(image,0,0)) : image;
      const pixels = canvas.getContext('2d').getImageData(0,0,image.width,image.height);
      frameBounds.set(image,opaqueBounds(pixels));
    }
    return frameBounds.get(image);
  }

  const seatContacts = new WeakMap();
  function seatContact(frame) {
    if (seatContacts.has(frame)) return seatContacts.get(frame);
    const pixels = frame.getContext('2d').getImageData(0, 0, frame.width, frame.height);
    const {left, top, right, bottom} = opaqueBounds(pixels);
    const width = right - left;
    let contact = [64, 96];
    if (width > 0) {
      // The right-facing reading poses extend their boots past the rear hem.
      const feetTop = bottom - Math.ceil((bottom - top) * .14);
      const feetLeft = opaqueBounds(pixels, feetTop).left;
      const rear = Math.max(left + Math.ceil(width * .32), feetLeft - Math.ceil(width * .09));
      const minWidth = Math.ceil(width * .16);
      for (let y = bottom - 1; y >= top; y--) {
        let count = 0, sum = 0;
        for (let x = left; x < rear; x++) {
          if (!pixels.data[(y * frame.width + x) * 4 + 3]) continue;
          sum += x;
          count++;
        }
        if (count >= minWidth) {
          contact = [round(sum / count), y + 1];
          break;
        }
      }
    }
    seatContacts.set(frame, contact);
    return contact;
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
    if (frame === canvas) frameBounds.set(frame, opaqueBounds(pixels));
    return frame;
  }

  const costumes = {
    toddler: [60, '#b87088', '#f6ccd2'], child: [94, '#428a91', '#b2ece4'],
    academy: [106, '#315fa9', '#90b8e9'], north: [110, '#39758b', '#a3d8df']
  };

  // Hand offsets from the registered feet, in run_1…run_6, run_a, run_b order.
  const parcelHands = {
    toddler: [[15,-36],[7,-22],[14,-38],[14,-36],[8,-23],[14,-38],[-31,-28],[-32,-30]],
    child: [[16,-58],[8,-40],[17,-59],[16,-58],[7,-40],[17,-57],[20,-48],[29,-54]],
    academy: [[23,-70],[17,-58],[23,-72],[20,-66],[17,-59],[23,-72],[43,-68],[13,-71]],
    north: [null,null,null,null,null,null,[42,-66],[35,-68]]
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
    if (['study','night','salon','classroom'].includes(kind)) return room(c,kind==='night',kind==='salon');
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

  const studyChair = ['chair',121,149];
  const studyProps = [studyChair, ['desk',197,149]];
  const studyBooks = [...studyProps, ['books_small',213,104]];
  const propPlacements = new Map([
    ['read', studyBooks],
    ['lecture', studyBooks],
    ['cram', [...studyProps, ['books_tall',213,104]]],
    ['tea_party', [['tea_table',206,149], ['teapot',205,104], ['teacup',177,104], ['teacup',235,104]]],
    ['sword', [['dummy',223,149]]],
    ['footwork', Array.from({ length:7 }, (_,i) => ['step_mark',64+i*34,149-(i%2)*4])],
    ['etiquette', [['candelabra',78,146], ['candelabra',240,146]]],
    ['rest', [['mat',159,150]]],
    ['meditate', [['mat',159,150]]]
  ]);

  function backdrop(id,kind) {
    const key = id + ':' + kind;
    if (backdrops.has(key)) return backdrops.get(key);
    const canvas = surface(320,180,c => {
      set(c,kind);
      if (id === 'lecture') {
        rect(c,184,23,113,58,wood);
        rect(c,187,26,107,52,'#507d7c');
        poly(c,'#d9ead7',[[198,62],[217,35],[236,62]]);
        poly(c,'#507d7c',[[201,60],[217,38],[233,60]]);
        for (let i=0;i<4;i++) rect(c,246,36+i*7,31-(i*7)%16,1,'#d9ead7');
        rect(c,180,81,121,3,lightWood);
        rect(c,264,79,8,2,white);
      }
    });
    backdrops.set(key,canvas);
    return canvas;
  }

  function paintClassicProp(c,name,id) {
    switch (name) {
      case 'desk':
        desk(c,-41,-45,83,45);
        break;
      case 'chair':
        desk(c,-20,-29,41,29);
        rect(c,-20,-53,3,25,wood);
        break;
      case 'books_small':
      case 'books_tall':
        for (let i=0;i<(name==='books_tall'?5:2);i++) {
          const x=-15+i%2*3, y=-4-i*4;
          rect(c,x,y,30,4,i%2?wood:'#6888a2');
          rect(c,x+2,y+1,27,2,'#f7eed9');
          rect(c,x+4,y+2,20,1,'#e2d5b9');
        }
        break;
      case 'tea_table':
        desk(c,-42,-44,84,44);
        poly(c,'#fff9e8',[[-45,-45],[45,-45],[45,-35],[33,-38],[21,-32],[6,-38],[-8,-33],[-23,-38],[-45,-35]]);
        break;
      case 'teapot':
        poly(c,'#b3d9dd',[[-8,-2],[-12,-8],[-9,-15],[-2,-19],[8,-18],[14,-12],[12,-5],[8,-1]]);
        poly(c,white,[[-10,-14],[-5,-17],[2,-18],[-1,-13],[-7,-10],[-7,-5],[-10,-8]]);
        poly(c,'#88b6c2',[[-11,-8],[-19,-15],[-20,-18],[-16,-17],[-9,-13]]);
        rect(c,12,-15,5,2,gold);
        rect(c,17,-13,2,6,gold);
        rect(c,12,-7,6,1,gold);
        rect(c,-5,-19,13,1,gold);
        rect(c,0,-22,3,3,gold);
        break;
      case 'teacup':
        rect(c,-7,-1,15,1,'#9ebdc3');
        poly(c,white,[[-5,-8],[5,-8],[3,-1],[-2,-1]]);
        rect(c,-4,-8,8,1,wood);
        rect(c,5,-6,3,1,gold);
        rect(c,6,-5,2,2,gold);
        break;
      case 'dummy':
        rect(c,-2,-67,7,64,wood);
        rect(c,0,-61,1,54,lightWood);
        desk(c,-19,-4,39,5);
        poly(c,lightWood,[[-15,-68],[-8,-73],[5,-73],[12,-67],[12,-56],[7,-50],[-9,-50],[-15,-55]]);
        for (let y=-66;y<-53;y+=3) rect(c,-13,y,23,1,'#bc8f65');
        rect(c,-24,-48,48,5,wood);
        rect(c,-22,-48,44,1,lightWood);
        break;
      case 'step_mark':
        poly(c,'#82a9b9',[[-9,1],[-4,-2],[5,-2],[9,0],[4,2],[-7,3]]);
        rect(c,-5,0,10,1,white);
        break;
      case 'candelabra':
        rect(c,-1,-41,2,40,lightWood);
        rect(c,-6,-42,12,2,gold);
        rect(c,-6,-2,12,2,wood);
        rect(c,-2,-52,4,10,white);
        rect(c,-1,-55,2,3,gold);
        break;
      case 'mat':
        rect(c,-75,-4,143,7,id==='rest'?'#cdaaad':'#8fb8b1');
        for (const y of [-3,1]) rect(c,-72,y,137,1,'#faf1dc');
        for (let x=-74;x<68;x+=4) rect(c,x,3,1,2,white);
        break;
    }
  }

  const familyFallbackStyles = {
    family_claude: [36, 112, '#86a4ab', '#aab5c0'],
    family_sophia: [36, 104, '#788da6', '#aab5c0'],
    family_beatrice_child: [25, 71, '#658da3', '#d3af78'],
    family_beatrice_young: [32, 92, '#658da3', '#d3af78'],
    family_alice_child: [24, 64, '#927f9c', '#e4c800']
  };

  function familySprite(name) {
    const prop = propImages.get(name) || propImages.get(familyLegacyProps[name]);
    if (prop) return prop;
    if (!familyFallbacks.has(name)) {
      const [w,h,cloth,hair] = familyFallbackStyles[name];
      const image = surface(36,100,c => {
        c.translate(18,100);
        poly(c,hair,[[-10,-92],[-4,-100],[5,-100],[11,-91],[9,-72],[-8,-74]]);
        poly(c,'#f2d5c0',[[-8,-92],[0,-91],[4,-93],[6,-82],[-2,-77],[-8,-82]]);
        rect(c,-7,-88,3,1,navy);
        poly(c,cloth,[[-5,-78],[7,-79],[11,-64],[10,-32],[18,-3],[-17,-3],[-8,-34]]);
        rect(c,-7,-36,17,2,gold);
        poly(c,white,[[-5,-78],[7,-79],[2,-70]]);
        rect(c,-10,-3,7,3,navy);
        rect(c,4,-3,7,3,navy);
      });
      const fitted = surface(w,h,c => c.drawImage(image,0,0,w,h));
      familyFallbacks.set(name,{ image:fitted, anchor:[round(w/2),h] });
    }
    return familyFallbacks.get(name);
  }

  function propLayer(id) {
    const placements = propPlacements.get(id);
    if (!placements) return null;
    const cached = propLayers.get(id);
    if (cached && cached.revision === propRevision) return cached.canvas;
    const canvas = surface(320,180,c => {
      if (id === 'etiquette') {
        rect(c,78,145,162,12,'#b48696');
        for (const y of [146,154]) rect(c,78,y,162,1,gold);
      }
      for (const [name,x,y] of placements) {
        if (drawProp(c,name,x,y)) continue;
        c.save();
        c.translate(x,y);
        paintClassicProp(c,name,id);
        c.restore();
      }
    });
    propLayers.set(id, { canvas, revision:propRevision });
    return canvas;
  }

  const clamp = x => Math.max(0, Math.min(1, x));
  const easeOut = x => 1 - (1 - clamp(x)) ** 3;
  const fade = t => 4 * t * (1 - t);
  const particleSize = 13;
  const particleTypes = ['glint', 'gold', 'blue', 'shard', 'wood', 'dust', 'petal', 'drop', 'steam', 'sleep'];
  const particleOffsets = new Map(particleTypes.map((name,index) => [name,index*particleSize]));
  let particleAtlas;

  function pixelLine(c, color, x, y, toX, toY) {
    c.fillStyle = color;
    const dx = Math.abs(toX - x), dy = -Math.abs(toY - y);
    const sx = x < toX ? 1 : -1, sy = y < toY ? 1 : -1;
    let error = dx + dy;
    while (true) {
      c.fillRect(x, y, 1, 1);
      if (x === toX && y === toY) break;
      const next = 2 * error;
      if (next >= dy) { error += dy; x += sx; }
      if (next <= dx) { error += dx; y += sy; }
    }
  }

  function makeTiles() {
    if (tiles.size) return;
    const tile = (name,w,h,paint) => tiles.set(name,surface(w,h,paint));
    particleAtlas = surface(particleTypes.length * particleSize, particleSize, c => {
      const glints = [
        ['#678caf','#9ddbed','#e2faff','#fff'],
        ['#bb8056','#edb873','#ffe8a8','#fffcee'],
        ['#5285b9','#6fcfe5','#b9f5ff','#f8ffff']
      ];
      particleTypes.forEach((name,i) => {
        c.save();
        c.translate(i * particleSize,0);
        if (i < glints.length) {
          const [edge, mid, lit, core] = glints[i];
          poly(c,edge,[[6,0],[8,4],[13,6],[8,8],[6,13],[4,8],[0,6],[4,4]]);
          poly(c,mid,[[6,2],[7,5],[11,6],[7,7],[6,11],[5,7],[2,6],[5,5]]);
          rect(c,5,5,3,3,lit);
          rect(c,6,5,1,2,core);
        } else if (name === 'shard' || name === 'wood') {
          const colors = name === 'shard'
            ? ['#4c83bc','#81c9e4','#c6f5ff','#faffff']
            : ['#996446','#bc865b','#dfa573','#fff0be'];
          poly(c,colors[0],[[2,9],[4,5],[11,2],[10,7],[6,11]]);
          poly(c,colors[1],[[3,9],[6,7],[10,4],[9,7],[6,10]]);
          pixelLine(c,colors[2],4,7,10,3);
          rect(c,5,7,1,1,colors[3]);
        } else if (name === 'dust' || name === 'petal') {
          const colors = name === 'dust'
            ? ['#93979d','#b7b4ac','#ddd9cf','#faf4df']
            : ['#b76f88','#d68da2','#efaabc','#ffe1d8'];
          poly(c,colors[0],[[2,7],[4,4],[8,3],[11,4],[10,8],[7,10],[3,9]]);
          poly(c,colors[1],[[2,7],[5,5],[9,4],[10,5],[8,8],[4,9]]);
          rect(c,4,5,3,2,colors[2]);
          rect(c,5,5,1,1,colors[3]);
        } else if (name === 'drop') {
          poly(c,'#537fb1',[[7,1],[10,7],[10,9],[8,12],[5,12],[3,10],[3,7]]);
          poly(c,'#75d1e8',[[7,3],[9,8],[8,11],[5,11],[4,9],[4,7]]);
          rect(c,5,7,1,3,'#bff7ff');
          rect(c,6,6,1,1,'#fff');
        } else if (name === 'steam') {
          pixelLine(c,'#90aec2',6,11,8,8);
          pixelLine(c,'#c6dce5',8,8,5,5);
          pixelLine(c,'#eaf7f5',5,5,6,2);
          rect(c,6,2,1,1,white);
        } else {
          pixelLine(c,'#4d698d',3,4,9,4);
          pixelLine(c,'#4d698d',9,4,3,10);
          pixelLine(c,'#4d698d',3,10,9,10);
          pixelLine(c,'#9cbdd6',3,3,9,3);
          rect(c,4,9,5,1,'#dbeef3');
          rect(c,5,9,2,1,white);
        }
        c.restore();
      });
    });

    for (const [name,rgb] of [['iceGlow','93,210,255'],['goldGlow','255,205,120']]) {
      tile(name,64,64,c => {
        const glow = c.createRadialGradient(32,32,0,32,32,32);
        glow.addColorStop(0,'rgba(250,254,255,.85)');
        glow.addColorStop(.18,'rgba('+rgb+',.64)');
        glow.addColorStop(.51,'rgba('+rgb+',.21)');
        glow.addColorStop(1,'rgba('+rgb+',0)');
        rect(c,0,0,64,64,glow);
      });
    }

    for (const [name,base,shade,lit,prism] of [
      ['crystal','#4b83b7','#6bb3d6','#c3f7ff','#a9afef'],
      ['amber','#a78475','#d1ae85','#fbecd0','#c8bee9']
    ]) {
      tile(name,27,45,c => {
        poly(c,base,[[14,0],[25,9],[27,27],[15,45],[3,36],[0,17]]);
        poly(c,shade,[[14,1],[24,10],[25,26],[15,43],[17,23]]);
        poly(c,lit,[[14,2],[17,13],[15,32],[13,42],[4,34],[1,17]]);
        poly(c,prism,[[17,24],[25,17],[25,26],[15,43]]);
        poly(c,'#edfaff',[[2,17],[13,4],[12,12],[5,20]]);
        poly(c,'#80cddd',[[3,27],[16,17],[13,30],[5,34]]);
        poly(c,'#f8ffff',[[5,25],[16,15],[15,18],[6,28]]);
        pixelLine(c,'#e1f8ff',16,12,14,32);
        pixelLine(c,'#faffff',14,1,24,9);
        pixelLine(c,'#eef9ff',25,27,15,42);
        rect(c,10,13,2,2,white);
      });
    }

    tile('water',35,35,c => {
      poly(c,'#4c80af',[[10,1],[22,0],[30,5],[34,12],[35,20],[31,29],[25,33],[14,35],[6,31],[1,24],[0,15],[4,7]]);
      poly(c,'#66b9db',[[10,2],[21,1],[29,6],[33,13],[33,21],[29,28],[23,32],[13,33],[7,29],[2,23],[1,15],[5,8]]);
      poly(c,'#8adcea',[[9,4],[22,2],[29,7],[31,14],[27,19],[20,20],[13,27],[7,27],[3,22],[2,15]]);
      poly(c,'#b9edf3',[[8,6],[16,4],[24,5],[25,9],[18,9],[10,14],[7,19],[4,18],[5,12]]);
      poly(c,'#a3b5ef',[[13,27],[20,23],[30,20],[29,25],[24,29],[17,31],[11,31]]);
      poly(c,'#c9f7fa',[[14,28],[21,25],[29,24],[24,28],[17,30],[12,30]]);
      pixelLine(c,'#f3ffff',6,12,11,7);
      rect(c,11,7,6,2,white);
      rect(c,8,12,2,2,'#edffff');
      rect(c,20,27,5,1,'#fbffff');
    });

    const face = [[0,82],[3,34],[12,19],[21,20],[34,4],[46,16],[52,80],[44,87],[8,87]];
    const branches = [
      [24,43,29,35],[29,35,26,28],[26,28,33,20],[33,20,34,13],
      [24,43,15,39],[15,39,11,43],[11,43,6,37],
      [24,43,28,50],[28,50,22,56],[22,56,26,64],[26,64,20,71],
      [28,50,36,47],[36,47,42,51],[42,51,46,48],
      [26,64,34,66],[34,66,37,73]
    ];
    for (let stage=0;stage<5;stage++) {
      tile('wall'+stage,68,88,c => {
        poly(c,'#5c93bd',[[3,34],[21,11],[46,0],[58,10],[67,75],[60,82],[44,87],[9,87],[0,82]]);
        poly(c,'#dff9ff',[[3,34],[12,19],[34,4],[46,0],[58,10],[46,16],[34,5],[21,22],[12,20]]);
        poly(c,'#83b9dd',[[46,16],[58,10],[67,75],[60,82],[52,80]]);
        poly(c,'#bde8f3',face);
        poly(c,'#e6fcfb',[[1,81],[4,36],[12,20],[21,21],[19,48],[10,84]]);
        poly(c,'#8acce3',[[10,84],[23,33],[34,8],[31,42],[26,68],[23,86]]);
        poly(c,'#a2aae0',[[27,83],[32,44],[45,18],[46,47],[43,84]]);
        poly(c,'#80b7dc',[[43,84],[46,44],[49,48],[51,79]]);
        poly(c,'#f2ffff',[[8,56],[18,38],[35,21],[33,28],[14,52]]);
        poly(c,'#dcfbff',[[23,73],[46,56],[47,59],[43,64],[23,76]]);
        pixelLine(c,'#f6ffff',34,5,46,16);
        pixelLine(c,'#e0f8ff',46,18,51,77);
        pixelLine(c,'#f5ffff',9,85,43,85);
        for (let i=0;i<stage*4;i++) {
          const [x,y,toX,toY] = branches[i];
          pixelLine(c,'#4579a5',x,y,toX,toY);
          pixelLine(c,'#f3ffff',x+1,y,toX+1,toY);
        }
      });
    }

    // Each smear has a taper, a bright leading edge and a separate afterglow.
    for (let frame=0;frame<8;frame++) {
      tile('slash'+frame,76,102,c => {
        const angle = -1.14 + frame * .26;
        const ribbon = (color, length, radius, width) => {
          const outer = [], inner = [];
          for (let step=0;step<=10;step++) {
            const f = step/10;
            const a = angle - length*f;
            const r = radius - f*f*13;
            outer.push([round(5+r*Math.cos(a)),round(58+r*Math.sin(a))]);
            const inside = r-Math.sin(Math.PI*f)**.67*width;
            inner.unshift([round(5+inside*Math.cos(a)),round(58+inside*Math.sin(a))]);
          }
          poly(c,color,outer.concat(inner));
        };
        ribbon('rgba(89,131,185,.6)',1.44,66,12);
        ribbon('#83c0dc',1.23,64,10);
        ribbon('#d1f1f7',1.01,64,7);
        ribbon('#fff7cf',.72,63,4);
        ribbon('#fffef4',.48,63,3);
      });
    }

    tile('seal',120,35,c => {
      for (const [rx,ry,color] of [[57,15,'#78abc5'],[55,14,'#defbff'],[46,10,'#a0d5de']]) {
        for(let deg=0;deg<360;deg+=2) {
          const a=deg*Math.PI/180;
          rect(c,60+round(rx*Math.cos(a)),17+round(ry*Math.sin(a)),1,1,color);
        }
      }
      for(let i=0;i<12;i++) {
        const a=i*tau/12, x=60+round(52*Math.cos(a)), y=17+round(12*Math.sin(a));
        poly(c,i%3?'#b9e5eb':'#f9e8b1',[[x,y-2],[x+3,y],[x,y+2],[x-3,y]]);
      }
    });

    tile('beam',45,148,c => {
      const light = c.createLinearGradient(0,0,0,148);
      light.addColorStop(0,'rgba(246,253,255,0)');
      light.addColorStop(.45,'rgba(146,235,255,.24)');
      light.addColorStop(.91,'rgba(213,248,255,.62)');
      light.addColorStop(1,'rgba(247,222,158,.41)');
      poly(c,light,[[3,0],[42,0],[39,68],[29,132],[23,148],[18,146],[9,120]]);
      poly(c,light,[[16,0],[28,0],[27,78],[23,142],[21,145],[19,129]]);
      poly(c,'rgba(255,249,223,.52)',[[23,49],[24,82],[22,139],[21,124]]);
    });

    tile('page',19,16,c => {
      poly(c,'#8e9da6',[[0,4],[9,2],[16,0],[19,10],[11,15],[2,16]]);
      poly(c,'#faf4df',[[0,4],[9,3],[16,1],[18,10],[11,14],[2,15]]);
      pixelLine(c,'#fffdf4',2,5,16,2);
      for(let i=0;i<3;i++) pixelLine(c,'#adbfc8',4,7+i*2,13+(i%2),4+i*2);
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
    tile('hare',33,29,c => {
      poly(c,'#9db9c8',[[18,14],[16,4],[18,1],[21,3],[23,12],[24,13],[26,2],[29,0],[29,8],[27,14],[32,17],[31,21],[26,22],[22,27],[16,28],[13,26],[7,28],[2,26],[4,20],[8,14],[15,12]]);
      poly(c,'#e0eef1',[[17,13],[21,13],[29,17],[29,20],[23,22],[12,20],[6,22],[8,17]]);
      rect(c,19,4,1,6,'#efcad0');
      rect(c,27,3,1,5,'#efd0d4');
      rect(c,26,15,2,2,navy);
      rect(c,26,15,1,1,white);
      rect(c,1,19,5,4,white);
    });
    tile('parcel',22,19,c => {
      poly(c,wood,[[0,4],[15,0],[22,3],[22,15],[7,19],[0,15]]);
      poly(c,lightWood,[[1,4],[15,1],[21,3],[7,7]]);
      rect(c,7,7,1,11,'#e8c398');
      poly(c,'#f3dfac',[[10,2],[13,1],[18,4],[18,16],[16,17],[16,5]]);
    });
    tile('shadow',53,9,c => {
      poly(c,'rgba(75,103,117,.18)',[[0,4],[8,1],[22,0],[39,1],[50,3],[53,5],[47,7],[31,9],[13,8],[3,6]]);
    });
  }

  function renderer(canvas, id, tier, look, duration, reduced, fallbackBackground, bedroom) {
    const c = canvas.getContext('2d', pixelContext);
    c.imageSmoothingEnabled = false;
    makeTiles();
    const running = ['run','footwork','field','errand'].includes(id);
    const family = id === 'family' ? familyMembers(look) : null;
    const sleepProp = 'sleep_' + look;
    const bedX = 166, bedY = 149;
    const power = tier + 1;
    const height = costumes[look][0];
    const ground = 148, actorX = 159;
    const palmY = ground - round(height * .55);
    const reach = round(height * .36);
    const cycle = tau * (1 + power * .5);
    const info = { w:320, h:180, ground, actorX, action:id, tier:tiers[tier], progress:0, reducedMotion:reduced };
    let sprites, gait, familyLayout, bedPose;

    function stamp(name,x,y,scale=1,alpha=1) {
      const img = tiles.get(name);
      c.globalAlpha = alpha;
      c.drawImage(img,round(x),round(y),Math.max(1,round(img.width*scale)),Math.max(1,round(img.height*scale)));
      c.globalAlpha = 1;
    }
    function particle(name,x,y,scale=1,alpha=1) {
      const size = Math.max(1,round(particleSize*scale));
      c.globalAlpha = alpha;
      c.drawImage(particleAtlas,particleOffsets.get(name),0,particleSize,particleSize,
        round(x-size/2),round(y-size/2),size,size);
      c.globalAlpha = 1;
    }
    function glow(name,x,y,w,h,alpha) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = alpha;
      c.drawImage(tiles.get(name),round(x-w/2),round(y-h/2),round(w),round(h));
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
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
    function seatedActor() {
      const [name,x,y] = studyChair;
      const chair = propImages.get(name);
      // The PNG cushion slopes down to the right. Use the top center of its seating area.
      const seatX = x + (chair ? 28 - chair.anchor[0] : 7);
      const seatY = y + (chair ? 35 - chair.anchor[1] : -29);
      const [hipX,hipY] = seatContact(frameFor('sit_read'));
      actor('sit_read',seatX + 64 - hipX,seatY + 124 - hipY);
    }
    function layoutFamily() {
      const members = family.map(name => {
        const { image,anchor } = familySprite(name);
        const { left,top,right,bottom } = boundsFor(image);
        return { image,left,top,width:right-left,height:bottom-top,feet:anchor[1]-top };
      }).sort((a,b) => a.feet - b.feet);
      let left = 64, right = 64;
      for (const pose of ['stand', ...gait]) {
        const bounds = boundsFor(frameFor(pose));
        left = Math.min(left,bounds.left);
        right = Math.max(right,bounds.right);
      }
      const margin = 10, gap = 7, walk = 22;
      const actorRoom = right - left + walk + gap * members.length;
      const familyWidth = members.reduce((sum,member) => sum + member.width,0);
      const scale = Math.min(1,(info.w - 2 * margin - actorRoom) / familyWidth,
        (ground - margin) / members[members.length - 1].feet);
      const widths = members.map(({width}) => Math.max(1,Math.floor(width * scale)));
      const total = actorRoom + widths.reduce((sum,w) => sum + w,0);
      const edge = Math.floor((info.w - total) / 2);
      let nextX = edge + right - left + walk + gap;
      const placements = members.map(({image,left,top,width,height,feet},i) => {
        const w = widths[i], h = Math.max(1,Math.floor(height * scale));
        const x = nextX, y = ground - round(feet * h / height);
        nextX += w + gap;
        return { image,left,top,width,height,x,y,w,h };
      });
      return { revision:propRevision, startX:edge + 64 - left, walk, placements };
    }
    function motes(name,x,y,t,spread,rise,count,scale=.63) {
      for (let i=0;i<count;i++) {
        const p=(t+i/count)%1;
        const opacity=fade(p);
        const offset=Math.sin(i*2.399+p*1.8)*spread*(.57+.43*p);
        particle(name,x+offset,y-p*rise,scale*(.56+opacity*.44),opacity*.84);
      }
    }
    function streams(x,y,t,radius,count) {
      for(let i=0;i<count;i++) {
        const angle = t*cycle+i*tau/count;
        for(let tail=4;tail>=0;tail--) {
          const a=angle-tail*.11;
          const r=radius+3*Math.sin(a*2+i);
          particle(tail ? 'blue' : 'glint',x+r*Math.cos(a),y+r*.42*Math.sin(a),
            tail ? .19 : .61, (1-tail*.18)*(.64+.25*Math.sin(a)));
        }
      }
    }
    function stride(t,fromX,toX) {
      const distance = (toX-fromX)*t;
      const pixelsPerFrame = (toX-fromX)*runFrameMs/duration;
      const beat = distance/pixelsPerFrame, step = Math.floor(beat), frame = step%gait.length;
      const x = fromX+step*pixelsPerFrame;
      const legacy = gait === legacyRunPoses;
      const feetY = legacy ? ground-2*frame : ground;
      for (let contact=Math.max(0,step-1); contact<=step; contact++) {
        const phase = contact%gait.length;
        if (phase !== 0 && phase !== 4) continue;
        const p = (beat-contact)/2;
        const origin = fromX+contact*pixelsPerFrame;
        for (let i=0;i<2+power;i++) {
          particle('dust',origin-8-i*3-p*(10+i*3),ground-2-p*(2+i*2),.26+p*.23,(1-p)**2*.65);
        }
      }
      if (id === 'field' || id === 'run') motes('petal',x-34,143,t*1.2,17,18,2,.48);
      actor(gait[frame],x,feetY);
      return [x,feetY,frame+(legacy ? runPoses.length : 0)];
    }
    function impact(x,y,p) {
      if (p < 0 || p >= 1) return;
      glow('goldGlow',x,y,51,39,(1-p)**2*.68);
      particle('gold',x,y,1.7-p,.9*(1-p));
      for(let i=0;i<9+power*3;i++) {
        const angle=(i*2.399)%tau, speed=15+(i*17)%36;
        const travel=(1-(1-p)**2)*speed;
        const px=x+Math.cos(angle)*travel, py=y+Math.sin(angle)*travel*.65+p*p*22;
        const chip=i%3===0;
        particle(chip?'wood':'gold',px,py,chip ? .52+.24*p : .48,1-p);
        if(!chip) particle('glint',px-Math.cos(angle)*4,py-Math.sin(angle)*3,.23,(1-p)*.65);
      }
    }
    function drawBackground(t, background, hasBed) {
      const { id: backgroundId, sceneId } = background;
      if (background.provider) {
        info.progress = t;
        c.save();
        try {
          background.provider.draw(c,sceneId,reduced ? 0 : t*duration,info);
        } catch (_) {
          failedProviders.add(backgroundId);
          background.provider = null;
        } finally {
          c.restore();
        }
      }
      if (!background.provider) c.drawImage(backdrop(id,sceneId),0,0);
      if (!hasBed) {
        const props = propLayer(id);
        if (props) c.drawImage(props,0,0);
      }
    }
    function draw(t) {
      const sleeper = bedroom?.provider && propImages.get(sleepProp);
      const bed = bedroom?.provider && !sleeper && propImages.has('bed_quilt') && propImages.get('bed');
      const hasBed = Boolean(sleeper || bed);
      drawBackground(t, hasBed ? bedroom : fallbackBackground, hasBed);
      const wave=Math.sin(t*cycle), bob=round(wave*3);
      switch(id) {
        case 'meditate':
          glow('iceGlow',159,141,121,25,.25+wave*.08);
          stamp('seal',105,130,.9,.68);
          motes('blue',156,138,t*.76,48,30,4+power,.49);
          actor('lie',156,146);
          break;
        case 'shape': {
          const x=142+reach, y=palmY-14+bob, size=.72+power*.12;
          const morph=clamp((t-.34)*5);
          glow('iceGlow',x,y,66,62,.42+.17*fade(morph));
          streams(x,y,t,23+power*3,3);
          stamp('water',x-17*size,y-17*size,size,1-morph);
          stamp('crystal',x-13*size,y-23*size,size,morph);
          particle('glint',x+7+wave*4,y-9, .87,.47+.5*fade(morph));
          motes('blue',x+2,y+23,t*1.5,28,29,5+power,.5);
          actor('cast',132);
          break;
        }
        case 'control': {
          const x=151+reach, y=palmY-12;
          glow('iceGlow',x,y,104,64,.31);
          streams(x,y,t,30+power*3,4);
          for(let i=0;i<2+power;i++) {
            const a=t*cycle*.65+i*tau/(2+power);
            const dx=Math.cos(a)*(28+power*3), dy=Math.sin(a)*15;
            const size=.29+.045*power+dy*.006;
            stamp('water',x+dx-17*size,y+dy-17*size,size,.96);
            particle('shard',x+dx*.85,y+dy+7,.39,.67);
          }
          actor('cast',133+(wave>.65?2:0));
          break;
        }
        case 'run':
          stride(t,62,180+power*14);
          break;
        case 'sword': {
          const phase=reduced ? .56 : (t*(tier===2?2:1))%1;
          const hit=phase>=.405 && phase<.79;
          const sweep=(phase-.385)*4.5;
          if(sweep>=0 && sweep<1.42) {
            const smear=Math.min(7,Math.floor(sweep*8));
            if (smear>1) stamp('slash'+(smear-2),170,51,1,.27*(1-clamp((sweep-.8)*1.6)));
            stamp('slash'+smear,173,50,1,1-clamp((sweep-.48)*1.08));
          }
          impact(228,104,reduced ? .23 : (phase-.48)*3.45);
          actor(hit?'swing_strike':'swing_windup',hit?174:154);
          break;
        }
        case 'footwork': {
          const step=t*(3+power), p=step%1;
          const mark=Math.floor(step);
          stamp('seal',34+34*mark,140-(mark%2)*4,.5,.75*(1-p));
          stride(t,62,62+34*(3+power));
          break;
        }
        case 'field': {
          const [x]=stride(t,69,197);
          const hop=clamp(((t*duration/420)%1-.18)/.64);
          const lift=round(4*hop*(1-hop)*(6+power));
          const name=lift ? 'hare_2' : 'hare_1';
          if (!drawProp(c,name,x+63,149-lift)) stamp('hare',x+47,120-lift);
          break;
        }
        case 'read': {
          const turn=t%1;
          glow('goldGlow',166,102,43,25,.25);
          stamp('page',156+easeOut(turn)*9,97-Math.sin(turn*Math.PI)*8,.88,.7+.3*fade(turn));
          motes('gold',168,106,t*.85,14,19,3,.43);
          seatedActor();
          break;
        }
        case 'lecture':
          glow('iceGlow',203+t*65,50+bob,27,18,.23);
          particle('blue',203+t*65,50+bob,.56,.79);
          stamp('page',157,92,.85);
          seatedActor();
          break;
        case 'cram':
          glow('goldGlow',178,88,79,59,.46+.12*wave);
          if (!drawProp(c,'lamp',176,104)) stamp('lamp',166,67);
          for(let i=0;i<power;i++) {
            const turn=(t*1.8+i/power)%1;
            stamp('page',143+turn*22,99-Math.sin(turn*Math.PI)*12,.72,fade(turn));
          }
          motes('gold',177,91,t*.9,21,21,3,.37);
          seatedActor();
          break;
        case 'etiquette':
          motes('petal',169,151,t,58,25,3+power,.53);
          particle('gold',215,133,.65,.26+.48*fade(t));
          actor(t>.25 && t<.84?'curtsy':'stand',158);
          break;
        case 'tea_party':
          for(const x of [177,235]) {
            for(let i=0;i<3;i++) {
              const p=(t*.9+i/3)%1;
              particle('steam',x+Math.sin(p*tau)*3,94-p*20,.66+p*.32,fade(p)*.76);
            }
          }
          motes('petal',204,144,t*.66,55,20,3,.58);
          actor('stand',124);
          break;
        case 'family': {
          if (!familyLayout || familyLayout.revision !== propRevision) familyLayout = layoutFamily();
          const { startX,walk,placements } = familyLayout;
          const approach = reduced ? 1 : clamp(t / .48);
          const step = Math.floor(t * duration / (runFrameMs * 1.5));
          const pose = approach < 1 ? gait[step % gait.length] : 'stand';
          const x = startX + approach * walk;
          const warmthX = (x + placements[0].x) / 2;
          glow('goldGlow',warmthX,123,63,42,.17);
          motes('gold',warmthX,132,t*.74,18,28,3,.42);
          for (const { image,left,top,width,height,x,y,w,h } of placements) {
            c.drawImage(image,left,top,width,height,x,y,w,h);
          }
          actor(pose,x);
          break;
        }
        case 'rest':
          if (sleeper) {
            drawProp(c,sleepProp,bedX,bedY);
            const x = round(bedX - sleeper.anchor[0]);
            const y = round(bedY - sleeper.anchor[1]);
            const elapsed = reduced ? 540 : t * duration;
            const breath = .5 - .5 * Math.cos(elapsed / 1600 * tau);
            glow('iceGlow',x+49,y+27,15,8,.10*breath);
            for (let i=0;i<2;i++) {
              const p = (elapsed / 1400 + i*.38) % 1;
              particle('sleep',x+27-p*4,y+8-p*11,.44+p*.17,fade(p)*.65);
            }
            break;
          }
          if (bed) {
            const mattressY = round(bedY - bed.image.height + bed.top);
            const pillowInset = round(bed.image.width / 12);
            const headX = round(bedX - bed.anchor[0]) + pillowInset;
            const frame = frameFor('lie');
            if (bedPose?.frame !== frame) {
              const { left, top, right, bottom } = boundsFor(frame);
              const width = right - left, height = bottom - top;
              const available = Math.max(1, bed.image.width - 2 * pillowInset);
              let image = frame;
              if (width > available) {
                const fittedHeight = Math.max(1, round(height * available / width));
                image = surface(available, fittedHeight, target => {
                  target.drawImage(frame,left,top,width,height,0,0,available,fittedHeight);
                });
              }
              // Nearest-neighbor resizing can drop edge pixels. Align the raster we draw.
              bedPose = { frame, image, bounds: boundsFor(image) };
            }
            const { left, top, bottom } = bedPose.bounds;
            const y = mattressY - bottom + 1;
            drawProp(c,'bed',bedX,bedY);
            c.drawImage(bedPose.image,headX-left,y);
            drawProp(c,'bed_quilt',bedX,bedY);
            const p = t % 1;
            particle('sleep',headX+5-p*5,y+top-5-p*11,.6,fade(p)*.55);
            break;
          }
          glow('goldGlow',126,124,116,66,.24);
          for(let i=0;i<3;i++) {
            const p=(t*.74+i/3)%1;
            particle('sleep',133-height*.32-p*19,142-height*.20-p*26,.84+p*.4,fade(p)*.95);
          }
          motes('petal',189,147,t*.68,33,16,3,.53);
          actor('lie',156,146);
          break;
        case 'errand': {
          const [x,feetY,frame]=stride(t,65,183+power*10);
          const [handX,handY]=(sprites.bank && parcelHands[look][frame]) || [height*.18,-height*.55];
          const parcelX=x+handX+3, parcelY=feetY+handY+7;
          if (!drawProp(c,'parcel',parcelX,parcelY)) {
            const scale=.8+power*.09;
            stamp('parcel',parcelX-11*scale,parcelY-9*scale,scale);
          }
          break;
        }
        case 'level_up': {
          const charge=easeOut(t*3);
          glow('goldGlow',actorX,127,145,67,.50*charge);
          stamp('beam',actorX-24,0,1.08,.83*charge);
          stamp('seal',actorX-59,126,1,.9*charge);
          motes('gold',actorX,147,t*1.47,37+power*5,110,11+power*3,.73);
          motes('blue',actorX,145,t*1.22,48,70,5+power,.53);
          actor(t<.3?'stand':'cast',157);
          break;
        }
        case 'bottleneck': {
          const p=clamp((t-.08)*3), x=207+round(Math.max(0,wave)*2);
          const orbX=142+reach+easeOut(p)*Math.max(0,x-142-reach-8);
          const orbY=105+bob*.4;
          stamp('wall'+Math.min(4,Math.floor(clamp((t-.20)*1.7)*5)),x,60);
          glow('iceGlow',x+13,105,70,73,.28+.34*fade(p));
          streams(orbX,orbY,t,13+power*2,2);
          stamp('water',orbX-11,orbY-11,.62,.94);
          particle('glint',x+17,103,1+.1*power,.38+.50*fade(p));
          motes('drop',x+8,121,t*1.8,14,31,6+power,.55);
          actor('cast',144+round(p*5));
          break;
        }
        case 'breakthrough': {
          const burst=easeOut((t-.13)*2.65);
          const pose=t<.22?'stand':'cast';
          const feetY=round(ground-burst*7);
          const stature=crownToFeet.get(frameFor(pose)) || height;
          const waist=feetY-stature*.37;
          glow('iceGlow',159,107,208,138,.53*burst);
          glow('goldGlow',159,141,178,67,.56*burst);
          stamp('beam',137,-8,1.08,.80*burst);
          stamp('beam',96,15,.82,.69*burst);
          stamp('beam',195,15,.82,.69*burst);
          stamp('seal',83,121,1.26,.96*burst);
          motes('gold',actorX,147,t*1.42,57+power*6,117,15+power*4,.8);
          motes('blue',actorX,147,t*1.8,77,101,11+power,.58);
          for (let i=0;i<5+power;i++) {
            const angle=t*tau*.49+i*tau/(5+power);
            const depth=Math.sin(angle);
            const dx=Math.cos(angle)*(35+burst*53);
            const y=waist+depth*stature*.23-17;
            const x=actorX+dx, size=(.49+burst*.32)*(1+depth*.14);
            stamp(i%3?'crystal':'amber',x-13*size,y,size,.42+.53*burst);
            const shimmer=clamp((Math.sin(t*18+i*2.4)-.42)*1.8)*burst;
            if (shimmer>0) {
              glow(i%3?'iceGlow':'goldGlow',x,y+9,42,42,shimmer*.39);
              particle(i%3?'glint':'gold',x+4,y+9,1.02,shimmer);
            }
          }
          actor(pose,actorX,feetY);
          break;
        }
        default:
          glow('goldGlow',actorX,92,93,93,.47);
          particle('gold',actorX,91,2.25+.4*wave,.91);
          streams(actorX,92,t,26+power*4,3);
      }
    }
    function useBank(bank) {
      sprites = cacheFor(look, bank);
      familyLayout = null;
      gait = legacyRunPoses;
      if ((running || family) && runPoses.every(pose => bank?.poses?.[pose])) {
        for (const pose of runPoses) {
          sprites.frames[pose] ||= decode(bank, pose);
          if (!sprites.frames[pose]) return;
        }
        gait = runPoses;
      }
    }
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
    const waitStartedAt = g.performance.now();
    const scene = scenes.get(actionId) || generic;
    const known = scene !== generic;
    const id = known ? actionId : 'generic';
    const tier = Math.max(0, tiers.indexOf(opts.tier));
    const age = opts.age ?? g.S?.ageY;
    const look = lookFor(age);
    if (Number.isFinite(age)) preloadOnIdle(opts.age);
    else if (known && !preloadedAdjacentLook) {
      preloadedAdjacentLook = true;
      preloadOnIdle(undefined, 'child');
    }
    const sceneId = sceneIds.has(opts.scene) ? opts.scene : scene[1];
    const bedroom = id === 'rest' && sceneId === 'bedroom' ? { id: 'pixel', sceneId, provider: null } : null;
    const background = { id: getBackground(), sceneId: bedroom ? scene[1] : sceneId, provider: null };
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
      const gain = element('span','raising-anim-gain');
      gain.append(element('span','raising-anim-gain-label',label), ' ',
        element('strong','raising-anim-gain-value',(value>0?'+':'−')+Math.abs(value).toFixed(1)));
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
    return new Promise(resolve => {
      let raf = 0, timer = 0, readyTimer = 0;
      let shownAt = Infinity;
      function resize() {
        const scale = Math.max(1,Math.floor(Math.min(g.innerWidth/1920,g.innerHeight/1080)*3));
        overlay.style.setProperty('--scene-width',320*scale+'px');
      }
      function finish() {
        if (active !== session) return;
        active = null;
        g.cancelAnimationFrame(raf);
        g.clearTimeout(timer);
        g.clearTimeout(readyTimer);
        g.removeEventListener('keydown',onKey,true);
        g.removeEventListener('resize',resize);
        overlay.removeEventListener('click',onClick);
        const restoreFocus = overlay.contains(doc.activeElement);
        overlay.remove();
        if (restoreFocus && previousFocus && previousFocus.isConnected && previousFocus.focus) {
          previousFocus.focus({preventScroll:true});
        }
        resolve();
      }
      function canSkip() {
        return g.performance.now() - shownAt >= skipDelayMs;
      }
      function onClick(event) {
        event.stopPropagation();
        if (close.contains(event.target) || canSkip()) finish();
      }
      function onKey(event) {
        if (event.key === 'Tab' && overlay.isConnected) {
          event.preventDefault();
          close.focus({preventScroll:true});
          return;
        }
        if ([' ', 'Space', 'Spacebar', 'Enter', 'Escape', 'Esc'].includes(event.key) || event.code === 'Space') {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (canSkip()) finish();
        }
      }
      const session = { finish };
      active = session;
      g.addEventListener('keydown',onKey,true);
      const timeout = new Promise(done => {
        readyTimer = g.setTimeout(done, Math.max(0, assetWaitMs - (g.performance.now() - waitStartedAt)));
      });
      const pendingLook = known ? loadLook(look) : null;
      const pendingProps = prepareProps(id, look, bedroom);
      const pendingBackgrounds = (bedroom ? [background, bedroom] : [background]).map(async candidate => {
        await prepareBackground(candidate);
        session.refresh?.();
      });
      function show() {
        if (active !== session || shownAt !== Infinity) return;
        g.clearTimeout(readyTimer);
        const needsLook = pendingLook && !(g.RAISING_PIXEL_SPRITES || {})[look];
        const painter = renderer(canvas,id,tier,look,duration,reduced,background,bedroom);
        if (reduced) session.refresh = () => {
          if (active === session) painter.draw(.62);
        };
        painter.draw(reduced ? .62 : 0);
        resize();
        g.addEventListener('resize',resize);
        (opts.mount || doc.body).append(overlay);
        shownAt = g.performance.now();
        overlay.addEventListener('click',onClick);
        close.focus({preventScroll:true});
        if (active !== session) return;
        function frame(now) {
          if (active !== session) return;
          const t = (now-shownAt)/duration;
          if (t >= 1) { finish(); return; }
          painter.draw(Math.max(0,t));
          raf = g.requestAnimationFrame(frame);
        }
        timer = g.setTimeout(finish,duration);
        if (!reduced) raf = g.requestAnimationFrame(frame);
        if (needsLook) pendingLook.then(bank => {
          if (bank && active === session) {
            painter.useBank(bank);
            session.refresh?.();
          }
        });
      }
      Promise.race([Promise.allSettled([pendingLook, pendingProps, ...pendingBackgrounds]), timeout]).then(show);
    });
  }

  g.RaisingPixelAnim = { play, skip, isEnabled, setEnabled, setBackground, getBackground };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => {
    if (!queuedPreload) preloadOnIdle();
  }, { once: true });
  else if (!queuedPreload) preloadOnIdle();
})(window, document);
