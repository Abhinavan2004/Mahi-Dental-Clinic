'use strict';
const find = s => document.querySelector(s);
const grid = find('.grid'), filters = find('nav'), dialog = find('dialog');
const movie = find('#movie'), play = find('#play'), slider = find('input'), stage = find('#stage');
let viewer, last, raf, loadEngine, current;
function el(tag, label, parent, style) {
  const n = document.createElement(tag);
  if (style) n.className = style;
  if (label) n.textContent = label;
  parent.appendChild(n);
  return n;
}
function show(group) {
  const visible = items.filter(d => group === 'All' || d.group === group);
  find('#count').textContent = visible.length + ' images';
  find('#heading').textContent = group === 'All' ? 'All images' : group;
  for (const btn of filters.children) btn.setAttribute('aria-pressed',String(btn.textContent === group));
  grid.replaceChildren();
  for (const entry of visible) {
    const card = el('article','',grid);
    const link = el('a','',card,entry.group==='Website art' ? 'frame art' : 'frame');
    link.href = entry.file;
    link.target = '_blank';
    link.rel = 'noopener';
    const img = el('img','',link);
    img.alt = entry.title;
    img.loading = 'lazy';
    img.src = entry.file;
    el('h3',entry.title,card);
    const links = el('div','',card,'links');
    const file = el('a',entry.file.endsWith('.png')?'PNG ↓':'WebP ↓',links);
    file.href = entry.file;
    file.download = '';
    if (entry.glb) {
      const raw = el('a','GLB ↓',links);
      raw.href = '../public/models/'+entry.glb+'.glb';
      raw.download = '';
    }
    if (entry.jaw || entry.procedure || entry.number) {
      const btn = el('button','View 3D',links,'live');
      btn.onclick = () => openViewer(entry);
    }
  }
}
for (const name of ['All', ...new Set(items.map(d=>d.group))]) {
  el('button',name,filters).onclick = () => show(name);
}
show('All');
function engine() {
  if (!loadEngine) loadEngine = new Promise((ok,bad)=>{
    const script = document.createElement('script');
    script.onload = () => customElements.get('dental-scene') ? ok() : bad();
    script.onerror = bad;
    script.src = 'Viewer/offline.js';
    document.head.appendChild(script);
  });
  return loadEngine;
}
function stop() {
  cancelAnimationFrame(raf);
  raf = 0;
  play.textContent = slider.valueAsNumber === 1000 ? 'Replay' : 'Play';
}
function progress() {
  viewer?.setAttribute('progress',String(slider.valueAsNumber/1000));
}
function tick(t) {
  slider.value = String(Math.min(1000,Math.round((t-last)/12)));
  progress();
  if (slider.valueAsNumber === 1000) stop();
  else raf = requestAnimationFrame(tick);
}
play.onclick = () => {
  if (raf) return stop();
  if (slider.valueAsNumber === 1000) slider.value = '0';
  last = performance.now() - slider.valueAsNumber*12;
  play.textContent = 'Pause';
  raf = requestAnimationFrame(tick);
};
slider.oninput = () => { stop(); progress(); };
async function openViewer(entry) {
  current = entry;
  movie.hidden = !entry.procedure;
  slider.value = '450';
  stop();
  find('#title').textContent = entry.title;
  stage.textContent = 'Opening 3D model…';
  if (!dialog.open) dialog.showModal();
  try { await engine(); }
  catch { stage.textContent = 'Please extract the full ZIP with its Viewer folder. You can also open the PNG directly.'; return; }
  if (!dialog.open || current !== entry) return;
  viewer = document.createElement('dental-scene');
  viewer.setAttribute('mode',entry.jaw?'mouth':entry.procedure?'procedure':'single');
  if (entry.jaw) viewer.setAttribute('jaw',entry.jaw);
  if (entry.number) viewer.setAttribute('tooth',entry.number);
  if (entry.section) viewer.setAttribute('section','true');
  if (entry.procedure) {
    viewer.setAttribute('procedure',entry.procedure);
    progress();
  }
  stage.replaceChildren(viewer);
}
find('#reset').onclick = () => openViewer(current);
find('#close').onclick = () => dialog.close();
dialog.onclose = () => {
  stop();
  current = viewer = null;
  stage.replaceChildren();
};
