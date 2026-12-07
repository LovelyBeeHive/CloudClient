// Procedural pixel art: every instance gets its own landscape banner and block
// icon, and every offline player a face, all generated from a seed. No assets.
(() => {
  function rng(seedText) {
    let a = [...String(seedText)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const shade = (rgb, amt) => rgb.map((v) => Math.max(0, Math.min(255, Math.round(v + amt))));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  const THEMES = {
    meadow: { sky: ['#5ea8f2', '#bfe2ff'], top: '#62b23c', fill: '#87592f', deep: '#7d7d84', tree: 'oak', leaves: '#3f8f2b', trunk: '#6b4a2b', clouds: true },
    cherry: { sky: ['#8fb7ff', '#ffd9ec'], top: '#6dbb45', fill: '#87592f', deep: '#7d7d84', tree: 'oak', leaves: '#f2a7cb', trunk: '#4a2f2a', clouds: true },
    desert: { sky: ['#f0a25a', '#ffe2b3'], top: '#ecd590', fill: '#dcc078', deep: '#c49f58', tree: 'cactus', leaves: '#4f8f3a', trunk: '#4f8f3a', sun: '#fff3c4' },
    snowy: { sky: ['#8db7e3', '#e8f3ff'], top: '#f5f9ff', fill: '#87592f', deep: '#7d7d84', tree: 'spruce', leaves: '#2f5d3a', trunk: '#4d3523', clouds: true },
    ocean: { sky: ['#4f9cf0', '#c9e8ff'], top: '#e8d49a', fill: '#d6be7e', deep: '#7d7d84', tree: 'none', water: '#2f7fd6', clouds: true },
    nether: { sky: ['#2a0707', '#6e1c12'], top: '#8a3030', fill: '#6f2525', deep: '#552020', tree: 'fungus', leaves: '#b8262b', trunk: '#5c2440', lava: '#ff8a1f' },
    end: { sky: ['#07091f', '#2b2163'], top: '#e9e7b4', fill: '#d8d59c', deep: '#c6c38a', tree: 'chorus', leaves: '#a77bbd', trunk: '#7c5a90', stars: true },
  };
  const THEME_NAMES = Object.keys(THEMES);

  function themeFor(seed) {
    return THEME_NAMES[Math.floor(rng(`${seed}:theme`)() * THEME_NAMES.length)];
  }

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const put = (x, y, rgb, a = 255) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const i = (y * w + x) * 4;
      img.data[i] = rgb[0];
      img.data[i + 1] = rgb[1];
      img.data[i + 2] = rgb[2];
      img.data[i + 3] = a;
    };
    const done = () => {
      ctx.putImageData(img, 0, 0);
      return c.toDataURL();
    };
    return { put, done };
  }

  const cache = new Map();
  const memo = (key, fn) => (cache.has(key) ? cache.get(key) : cache.set(key, fn()).get(key));

  /** A wide landscape banner (pixel size 96x48). */
  function scene(seed, themeName = themeFor(seed)) {
    return memo(`scene:${seed}:${themeName}`, () => {
      const W = 96;
      const H = 48;
      const t = THEMES[themeName];
      const r = rng(seed);
      const { put, done } = canvas(W, H);
      const [skyTop, skyBottom] = t.sky.map(hex);

      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, mix(skyTop, skyBottom, y / H));

      if (t.stars) for (let i = 0; i < 40; i++) put(Math.floor(r() * W), Math.floor(r() * 26), [255, 255, 255], 120 + r() * 135);
      if (t.sun) {
        const sx = 60 + Math.floor(r() * 20);
        for (let y = 6; y < 12; y++) for (let x = sx; x < sx + 6; x++) put(x, y, hex(t.sun));
      }
      if (t.clouds) {
        for (let i = 0; i < 4; i++) {
          const cx = Math.floor(r() * W);
          const cy = 4 + Math.floor(r() * 10);
          const cw = 8 + Math.floor(r() * 12);
          for (let x = 0; x < cw; x++) {
            put((cx + x) % W, cy, [255, 255, 255], 230);
            if (x > 2 && x < cw - 2) put((cx + x) % W, cy - 1, [255, 255, 255], 230);
          }
        }
      }

      // Height map: a few seeded sine waves, quantised to blocks.
      const p = [r() * 6, r() * 6, r() * 6];
      const base = themeName === 'ocean' ? 33 : 30;
      const heights = Array.from({ length: W }, (_, x) =>
        Math.round(base + Math.sin(x / 11 + p[0]) * 4 + Math.sin(x / 5 + p[1]) * 1.6 + Math.sin(x / 23 + p[2]) * 3),
      );
      const waterLevel = themeName === 'ocean' ? 34 : themeName === 'nether' ? 37 : 99;

      const top = hex(t.top);
      const fill = hex(t.fill);
      const deep = hex(t.deep);
      for (let x = 0; x < W; x++) {
        const h = heights[x];
        for (let y = h; y < H; y++) {
          const d = y - h;
          let c = d === 0 ? top : d < 4 ? fill : deep;
          if (d === 1 && themeName === 'snowy' && r() < 0.5) c = top;
          if (d > 5 && r() < 0.05) c = themeName === 'nether' ? [240, 200, 90] : [60, 60, 66];
          put(x, y, shade(c, (r() - 0.5) * 22));
        }
        if (waterLevel < 99) {
          const liquid = hex(t.water || t.lava);
          for (let y = waterLevel; y < h; y++) put(x, y, shade(liquid, (r() - 0.5) * 14 + (y === waterLevel ? 18 : 0)), themeName === 'ocean' ? 225 : 255);
        }
      }

      // Trees / plants on dry land.
      const leaves = hex(t.leaves || '#000000');
      const trunk = hex(t.trunk || '#000000');
      for (let x = 3; x < W - 3; x += 6 + Math.floor(r() * 9)) {
        const g = heights[x];
        if (g >= waterLevel || t.tree === 'none') continue;
        if (t.tree === 'cactus') {
          const hgt = 3 + Math.floor(r() * 3);
          for (let y = 1; y <= hgt; y++) put(x, g - y, shade(trunk, (r() - 0.5) * 20));
          continue;
        }
        if (t.tree === 'chorus') {
          const hgt = 4 + Math.floor(r() * 5);
          for (let y = 1; y <= hgt; y++) put(x, g - y, shade(trunk, (r() - 0.5) * 30));
          put(x - 1, g - hgt + 1, leaves);
          put(x + 1, g - hgt + 2, leaves);
          put(x, g - hgt - 1, shade(leaves, 30));
          continue;
        }
        const hgt = 3 + Math.floor(r() * 2);
        for (let y = 1; y <= hgt; y++) put(x, g - y, shade(trunk, (r() - 0.5) * 16));
        if (t.tree === 'spruce') {
          for (let layer = 0; layer < 4; layer++) {
            const w = 3 - Math.floor(layer / 1.4);
            for (let dx = -w; dx <= w; dx++) put(x + dx, g - hgt - layer + 1, shade(leaves, (r() - 0.5) * 22));
          }
          put(x, g - hgt - 3, hex('#f5f9ff'));
        } else {
          const cy = g - hgt;
          for (let dy = -3; dy <= 0; dy++) {
            const w = dy === -3 ? 1 : 2;
            for (let dx = -w; dx <= w; dx++) put(x + dx, cy + dy, shade(leaves, (r() - 0.5) * 30));
          }
        }
      }
      return done();
    });
  }

  /** A single 16x16 block in the theme's colours (top layer over fill). */
  function block(seed, themeName = themeFor(seed)) {
    return memo(`block:${seed}:${themeName}`, () => {
      const t = THEMES[themeName];
      const r = rng(`${seed}:block`);
      const { put, done } = canvas(16, 16);
      const top = hex(t.top);
      const fill = hex(themeName === 'end' || themeName === 'nether' || themeName === 'desert' ? t.top : t.fill);
      const edge = Array.from({ length: 16 }, () => 3 + Math.floor(r() * 3));
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const c = y < edge[x] ? top : fill;
          let v = (r() - 0.5) * 34;
          if (y === 15 || x === 15) v -= 14;
          if (y === 0 || x === 0) v += 10;
          put(x, y, shade(c, v));
        }
      }
      return done();
    });
  }

  /** Colours and the 8x8 face for a username; the same name always gives the same player. */
  function looks(name) {
    const r = rng(`face:${name.toLowerCase()}`);
    const skins = ['#f1c7a5', '#e0ac85', '#c68c63', '#9c6a45', '#6e4a2f', '#f6d6bd'];
    const hairs = ['#3b2414', '#5a3a1f', '#1d1d1f', '#c9a24a', '#8b3a1e', '#e6e1d6', '#3e5fa8', '#7d3fa6'];
    const eyes = ['#3b6fd1', '#3d8b3d', '#6b4426', '#2a2a2a', '#7c4fbf'];
    const skin = hex(skins[Math.floor(r() * skins.length)]);
    const hair = hex(hairs[Math.floor(r() * hairs.length)]);
    const eye = hex(eyes[Math.floor(r() * eyes.length)]);
    const fringe = 1 + Math.floor(r() * 2);
    const beard = r() < 0.25;
    const pixels = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        let c = skin;
        if (y < fringe || (y < fringe + 2 && (x === 0 || x === 7))) c = hair;
        if (beard && y >= 6) c = hair;
        pixels.push([x, y, shade(c, (r() - 0.5) * 14)]);
      }
    }
    pixels.push([1, 4, [255, 255, 255]], [2, 4, eye], [5, 4, eye], [6, 4, [255, 255, 255]], [3, 6, shade(skin, -45)], [4, 6, shade(skin, -45)]);
    const outfit = rng(`outfit:${name.toLowerCase()}`);
    const shirts = ['#3d7be0', '#d94f4f', '#3fa65a', '#e0a83d', '#8a56d6', '#2fb3b3', '#e07a3d', '#5b6b80'];
    const pants = ['#2f3b66', '#3a3a3f', '#4a3424', '#264d3a', '#5c5f66'];
    return {
      skin, hair, pixels,
      shirt: hex(shirts[Math.floor(outfit() * shirts.length)]),
      pants: hex(pants[Math.floor(outfit() * pants.length)]),
      shoes: [58, 58, 62],
    };
  }

  /** An 8x8 player face generated from a username (for offline accounts). */
  function face(name) {
    return memo(`face:${name}`, () => {
      const { put, done } = canvas(8, 8);
      for (const [x, y, c] of looks(name).pixels) put(x, y, c);
      return done();
    });
  }

  /** A full 64x64 skin to show for players who haven't picked one. */
  function skin(name) {
    return memo(`skin:${name}`, () => {
      const L = looks(name);
      const r = rng(`skin:${name.toLowerCase()}`);
      const { put, done } = canvas(64, 64);
      const fill = (x0, y0, w, h, color, noise = 10) => {
        for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, shade(color, (r() - 0.5) * noise));
      };
      // Box layout: [u, v, width, height, depth]
      const box = (u, v, w, h, d, color) => fill(u, v, 2 * (w + d), h + d, color);
      box(0, 0, 8, 8, 8, L.skin); // head
      fill(8, 0, 8, 8, L.hair); // top of head
      fill(24, 8, 8, 8, L.hair); // back of head
      fill(0, 8, 8, 3, L.hair);
      fill(16, 8, 8, 3, L.hair); // sides
      for (const [x, y, c] of L.pixels) put(8 + x, 8 + y, c); // face
      box(16, 16, 8, 12, 4, L.shirt); // body
      box(40, 16, 4, 12, 4, L.skin); // right arm
      box(32, 48, 4, 12, 4, L.skin);
      fill(40, 20, 16, 4, L.shirt); // sleeves
      fill(32, 52, 16, 4, L.shirt);
      fill(44, 16, 4, 4, L.shirt);
      fill(36, 48, 4, 4, L.shirt);
      box(0, 16, 4, 12, 4, L.pants); // legs
      box(16, 48, 4, 12, 4, L.pants);
      fill(0, 29, 16, 3, L.shoes);
      fill(16, 61, 16, 3, L.shoes);
      fill(8, 16, 4, 4, L.shoes);
      fill(24, 48, 4, 4, L.shoes);
      return done();
    });
  }

  window.Pixels = { scene, block, face, skin, themeFor, THEMES: THEME_NAMES };
})();
