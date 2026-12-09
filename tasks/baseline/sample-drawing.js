// Sample drawing for the CRA → Vite baseline (Task 1) and comparison (Task 4).
// Paste into the page of a freshly loaded isometricks build. Returns the exported SVG text, its
// SHA-256 and whether it matches tasks/baseline/reference.svg.
// The export is captured in the page (anchor click blocked), so no file is downloaded.
(async () => {
  const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const click = async (el) => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(); };
  const setInput = async (el, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await wait();
  };
  const layer = () => [...document.querySelectorAll('svg.Frame-svg g.TrianglesGrid')].pop();
  const tri = async (i) => {
    const polys = layer().querySelectorAll('polygon');
    if (i >= polys.length) throw new Error(`triangle ${i} out of range (${polys.length})`);
    await click(polys[i]);
  };
  const face = (name) => click($(`button.${name}.toolbar-btn`));
  const colour = async (value, target) => {
    await click($('button.palette'));
    await setInput($('.color-input input'), value);
    const targets = { left: 0, top: 1, right: 2 };
    const btn = target === 'background'
      ? $('button.background-target')
      // the face handlers are on the <polygon> inside each button, not on the button
      : document.querySelectorAll('.faces-wrapper button')[targets[target]].querySelector('polygon');
    await click(btn);
    await click($('button.palette'));
  };

  // 1. Grid size: 8 faces wide, 6 faces high
  await click($('button.grid-size'));
  const [w, h] = document.querySelectorAll('.custom-size-input');
  await setInput(w, '8');
  await setInput(h, '6');
  await click($('button.apply-grid-size'));
  if ($('.grid-size-dropdown')) await click($('button.grid-size'));
  const triangles = layer().querySelectorAll('polygon').length;

  // 2. One face of each type, default colours
  await face('left'); await tri(20);
  await face('top'); await tri(35);
  await face('right'); await tri(50);

  // 3. Custom colours (faces and background), then more faces
  await colour('#e63946', 'left');
  await colour('rgb(42, 157, 143)', 'top');
  await colour('gold', 'background');
  await face('left'); await tri(65);
  await face('top'); await tri(80);

  // 4. Erase one face, undo the erase, redo it
  await face('erase'); await tri(20);
  await click($('button.backward'));
  await click($('button.forward'));

  // 5. Export, captured in the page
  // file-saver creates a blob URL, then dispatches a click on an <a download>. Keep the blob and
  // swallow that click so the browser downloads nothing.
  let blob = null;
  const origCreate = URL.createObjectURL;
  const origDispatch = HTMLAnchorElement.prototype.dispatchEvent;
  URL.createObjectURL = (b) => { blob = b; return origCreate.call(URL, b); };
  HTMLAnchorElement.prototype.dispatchEvent = function (e) {
    return this.hasAttribute('download') ? true : origDispatch.call(this, e);
  };
  try {
    await click($('button.download'));
    await wait(300);
  } finally {
    URL.createObjectURL = origCreate;
    HTMLAnchorElement.prototype.dispatchEvent = origDispatch;
  }
  if (!blob) throw new Error('export produced no blob');
  const svgText = await blob.text();
  const drawn = [...document.querySelectorAll('svg.Frame-svg polygon')].length;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(svgText));
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const REFERENCE = '0054afeb5eccff99fc7a323e7943e1101ab6378d9ed5c410963663724a02899a';
  return { triangles, drawn, svgText, hash, matchesReference: hash === REFERENCE };
})();
