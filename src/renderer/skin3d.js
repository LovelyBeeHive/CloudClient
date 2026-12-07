// A 3D player model built from CSS boxes textured with a Minecraft skin.
// Drag to spin it; it turns slowly on its own otherwise.
//   SkinModel.html(skinUrl, { slim, scale, legacy })  -> markup
//   SkinModel.mount(element)                          -> enables dragging, returns a stop function
//   SkinModel.isLegacy(skinUrl)                       -> Promise<boolean> (64×32 skins)
(() => {
  // Each part: [name, x, y, w, h, d, u, v, overlay u, overlay v] in skin pixels.
  // x/y is the centre of the part, measured from the middle of the body, y pointing down.
  const parts = (slim) => {
    const aw = slim ? 3 : 4;
    return [
      ['head', 0, -12, 8, 8, 8, 0, 0, 32, 0],
      ['body', 0, -2, 8, 12, 4, 16, 16, 16, 32],
      ['arm-r', -(4 + aw / 2), -2, aw, 12, 4, 40, 16, 40, 32],
      ['arm-l', 4 + aw / 2, -2, aw, 12, 4, 32, 48, 48, 48],
      ['leg-r', -2, 10, 4, 12, 4, 0, 16, 0, 32],
      ['leg-l', 2, 10, 4, 12, 4, 16, 48, 0, 48],
    ];
  };

  function box(url, S, texH, w, h, d, u, v) {
    const faces = [
      // [face, width, height, texture u, texture v, transform]
      ['front', w, h, u + d, v + d, `translateZ(${(d * S) / 2}px)`],
      ['back', w, h, u + 2 * d + w, v + d, `rotateY(180deg) translateZ(${(d * S) / 2}px)`],
      ['right', d, h, u, v + d, `rotateY(-90deg) translateZ(${(w * S) / 2}px)`],
      ['left', d, h, u + d + w, v + d, `rotateY(90deg) translateZ(${(w * S) / 2}px)`],
      ['top', w, d, u + d, v, `rotateX(90deg) translateZ(${(h * S) / 2}px)`],
      ['bottom', w, d, u + d + w, v, `rotateX(-90deg) translateZ(${(h * S) / 2}px)`],
    ];
    return faces
      .map(
        ([, fw, fh, tu, tv, t]) =>
          `<i style="width:${fw * S}px;height:${fh * S}px;margin:${(-fh * S) / 2}px 0 0 ${(-fw * S) / 2}px;` +
          `background-image:url('${url}');background-size:${64 * S}px ${texH * S}px;background-position:${-tu * S}px ${-tv * S}px;transform:${t}"></i>`,
      )
      .join('');
  }

  function html(url, { slim = false, scale = 7, legacy = false } = {}) {
    const S = scale;
    const texH = legacy ? 32 : 64;
    const out = parts(slim).map(([name, x, y, w, h, d, u, v, ou, ov]) => {
      let base = [u, v];
      let mirror = '';
      // Old 64×32 skins have no separate left limbs: mirror the right ones.
      if (legacy && (name === 'arm-l' || name === 'leg-l')) {
        base = name === 'arm-l' ? [40, 16] : [0, 16];
        mirror = ' scaleX(-1)';
      }
      const overlay =
        name === 'head' || !legacy
          ? `<div class="layer" style="transform:scale3d(${(w + 0.5) / w},${(h + 0.5) / h},${(d + 0.5) / d})">${box(url, S, texH, w, h, d, ou, ov)}</div>`
          : '';
      return `<div class="part ${name}" style="transform:translate3d(${x * S}px,${y * S}px,0)${mirror}">
        <div class="layer">${box(url, S, texH, w, h, d, base[0], base[1])}</div>${overlay}</div>`;
    });
    return `<div class="skin3d" style="height:${34 * S}px;width:${20 * S}px"><div class="model">${out.join('')}</div></div>`;
  }

  function isLegacy(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.naturalHeight === 32);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  /** Make a model draggable; it keeps turning slowly when left alone. */
  function mount(root) {
    const model = root.querySelector('.model');
    if (!model) return () => {};
    let angle = -25;
    let tilt = -8;
    let dragging = null;
    let idleAt = 0;
    let frame = 0;
    const apply = () => (model.style.transform = `rotateX(${tilt}deg) rotateY(${angle}deg)`);
    const tick = () => {
      if (!root.isConnected) return; // the page was redrawn
      if (!dragging && Date.now() > idleAt) angle += 0.25;
      apply();
      frame = requestAnimationFrame(tick);
    };
    root.addEventListener('pointerdown', (e) => {
      dragging = { x: e.clientX, y: e.clientY, angle, tilt };
      root.setPointerCapture(e.pointerId);
      root.classList.add('grabbing');
    });
    root.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      angle = dragging.angle + (e.clientX - dragging.x) * 0.6;
      tilt = Math.max(-30, Math.min(30, dragging.tilt - (e.clientY - dragging.y) * 0.3));
    });
    const end = () => {
      dragging = null;
      idleAt = Date.now() + 2500;
      root.classList.remove('grabbing');
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
    tick();
    return () => cancelAnimationFrame(frame);
  }

  window.SkinModel = { html, mount, isLegacy };
})();
