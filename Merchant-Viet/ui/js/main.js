// ABI: Merchant Helper — Wiring the controls, settings, updates and the two views; runs last.
// Plain script (no modules): all files share one global scope; index.html loads them in order.
'use strict';

// ---------- Events ----------
ui.start.onclick = start;
ui.stop.onclick = stop;

$('btnLib').onclick = () => ui.libDir.click();
ui.libDir.onchange = e => {
  const files = [...e.target.files].map(f => ({ path: f.webkitRelativePath || f.name, blob: f }));
  e.target.value = '';
  if (files.length) importLibrary(files);
};
$('blue').checked = includeBlue;
$('blue').onchange = e => {
  includeBlue = e.target.checked;
  try { localStorage.setItem(BLUE_KEY, JSON.stringify(includeBlue)); } catch {}
  clearOddsCache();
  renderSounds();
  drawMap();
};
ui.mapProfile.onchange = () => {
  selectedMap = ui.mapProfile.value;
  selectedDifficulty = '';
  profile = '';
  try {
    localStorage.setItem(MAP_KEY, JSON.stringify(selectedMap));
    localStorage.setItem(DIFFICULTY_KEY, JSON.stringify(selectedDifficulty));
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {}
  clearOddsCache();
  renderDifficulty();
  renderSounds();
  drawMap();
};
ui.difficulty.onchange = () => {
  selectedDifficulty = ui.difficulty.value;
  const selected = profiles.find(p => p.map === selectedMap && p.mode === selectedDifficulty);
  profile = selected ? String(selected.id) : '';
  try {
    localStorage.setItem(DIFFICULTY_KEY, JSON.stringify(selectedDifficulty));
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {}
  clearOddsCache();
  renderSounds();
  drawMap();
};

function addSound() {
  const name = ui.newName.value.trim();
  if (!name) { ui.newName.focus(); return; }
  sounds.unshift({ id: uid(), name, waves: [], items: [] });
  ui.newName.value = '';
  saveSounds();
}
$('btnAdd').onclick = addSound;
ui.newName.addEventListener('keydown', e => { if (e.key === 'Enter') addSound(); });

ui.imgFile.onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f || !imgTarget) return;
  try {
    imgTarget.sound.items[imgTarget.index].img = await resizeImage(f);
    saveSounds();
  } catch (err) { report('error', tr('log.imgFail', { msg: err.message })); }
  imgTarget = null;
};


// Manual assignment: a click puts the last sound on a cargo, a right click clears it
function mapCargoAt(e) {
  const { minC, minR } = mapBounds();
  const p = canvasPos(ui.map, e);
  const C = minC + Math.floor(p.x * ui.map.width / MAP_U), R = minR + Math.floor(p.y * ui.map.height / MAP_U);
  const hit = placedCargo().find(([, r]) => C >= r.C && C < r.C + r.w && R >= r.R && R < r.R + r.h);
  return hit ? hit[0] : null;
}
function assignSound(key) {
  if (!key || !lastResult) return;
  const rec = cargo.get(key), sound = soundById(lastResult.soundId);
  if (!soundOddsForCargo(sound, rec).length) {
    report('warning', tr('card.conflict'));
    return;
  }
  if (lastKey && results.get(lastKey) === lastResult) results.delete(lastKey);
  results.set(key, lastResult);
  lastKey = key;
  drawMap();
}
function clearSound(key) {
  if (!key) return;
  results.delete(key);
  if (key === lastKey) lastKey = null;
  drawMap();
}
ui.map.addEventListener('click', e => assignSound(mapCargoAt(e)));
ui.map.addEventListener('mousemove', showMapPop);
ui.map.addEventListener('mouseleave', () => { if (document.activeElement !== ui.map) $('mapPop').hidden = true; });
ui.map.addEventListener('contextmenu', e => { e.preventDefault(); clearSound(mapCargoAt(e)); });

// Keyboard: arrows choose a cargo (the nearest one that way), Enter gives it the last sound, Delete clears it

function moveMapFocus(dx, dy) {
  const placed = placedCargo();
  if (!placed.length) return;
  const at = mapFocus && cargo.get(mapFocus);
  const mid = r => [r.C + r.w / 2, r.R + r.h / 2];
  if (!at) { mapFocus = placed.slice().sort(([, a], [, b]) => a.R - b.R || a.C - b.C)[0][0]; return; }
  const [x0, y0] = mid(at);
  let best = null, bestD = Infinity;
  for (const [key, r] of placed) {
    const [x, y] = mid(r), ax = (x - x0) * dx, ay = (y - y0) * dy;
    if (key === mapFocus || (dx ? ax <= 0 : ay <= 0)) continue;
    const d = Math.hypot(x - x0, y - y0) + (dx ? Math.abs(y - y0) : Math.abs(x - x0)) * 2; // straight ahead first
    if (d < bestD) { bestD = d; best = key; }
  }
  if (best) mapFocus = best;
}
function showFocusPop() {
  const r = mapFocus && cargo.get(mapFocus);
  if (!r) { $('mapPop').hidden = true; return; }
  const { minC, minR } = mapBounds(), box = ui.map.getBoundingClientRect();
  const k = box.width / ui.map.width;
  showPopFor(mapFocus, box.left + (r.C - minC) * MAP_U * k, box.top + (r.R - minR + r.h / 2) * MAP_U * k);
}
ui.map.addEventListener('keydown', e => {
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (dir) moveMapFocus(...dir);
  else if (e.key === 'Enter' || e.key === ' ') assignSound(mapFocus);
  else if (e.key === 'Delete' || e.key === 'Backspace') clearSound(mapFocus);
  else if (e.key === 'Escape') { $('mapPop').hidden = true; return; }
  else return;
  e.preventDefault();
  drawMap();
  showFocusPop();
});
ui.map.addEventListener('focus', () => { if (!mapFocus) moveMapFocus(0, 0); drawMap(); showFocusPop(); });
ui.map.addEventListener('blur', () => { $('mapPop').hidden = true; drawMap(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') drawMap(); });

$('btnExport').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 2, sounds })], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'abi-mh-sounds.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('btnImport').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const incoming = normalizeSounds(data.sounds || data);
    const ids = new Set(sounds.map(s => s.id));
    for (const s of incoming) { if (ids.has(s.id)) s.id = uid(); sounds.push(s); }
    saveSounds();
    log(tr('log.imported', { n: incoming.length }));
  } catch (err) { report('error', tr('log.importFail', { msg: err.message })); }
  e.target.value = '';
};
$('btnClear').onclick = () => {
  if (confirm(tr('confirm.clear'))) { sounds = []; results = new Map(); saveSounds(); }
};
const syncLabels = () => { ui.sensVal.textContent = ui.sens.value + ' ' + tr('unit.db'); ui.thrVal.textContent = ui.thr.value + '%'; };
ui.sens.oninput = ui.thr.oninput = syncLabels;

// Display mode. With one monitor the result card and the map go into an always-on-top window over the
// game (Document Picture-in-Picture, Chrome/Edge). The elements are moved there, not copied, so they keep
// updating; when the window closes they come back. It belongs on the left half of the screen: only the
// right half (the merchant) is captured, so the overlay never gets in the way of recognition.
async function openOverlay() {
  if (overlayWin) return;
  let w;
  if (APP) {
    w = window.open('about:blank', 'abi-overlay', 'width=380,height=600'); // the app makes it always on top
    if (!w) { report('error', tr('log.noPip')); return; }
  } else {
    if (!('documentPictureInPicture' in window)) { report('error', tr('log.noPip')); return; }
    try { w = await documentPictureInPicture.requestWindow({ width: 380, height: 600 }); }
    catch { report('error', tr('log.noPip')); return; }
  }
  overlayWin = w;
  for (const ss of document.styleSheets) {
    try {
      const st = w.document.createElement('style');
      st.textContent = [...ss.cssRules].map(r => r.cssText).join('\n');
      w.document.head.append(st);
    } catch {}
  }
  w.document.title = tr('app');
  w.document.documentElement.dataset.theme = document.documentElement.dataset.theme;
  w.document.documentElement.lang = document.documentElement.lang;
  w.document.body.classList.add('overlay-window');
  const box = w.document.createElement('div');
  box.className = 'overlay';
  w.document.body.append(box);
  overlayParts = [ui.result, $('mapWrap')].map(el => {
    const ph = document.createComment('overlay');
    el.replaceWith(ph);
    box.append(el);
    return { el, ph };
  });
  w.addEventListener('pagehide', () => {
    for (const { el, ph } of overlayParts) ph.replaceWith(el);
    overlayParts = [];
    overlayWin = null;
    updateModeUi();
  });
  log(tr('log.overlay'));
  updateModeUi();
}

function updateModeUi() {
  const button = $('btnOverlay');
  button.hidden = mode !== 'overlay';
  button.dataset.i18n = overlayWin ? 'btn.overlayClose' : 'btn.overlay';
  button.textContent = tr(button.dataset.i18n);
  $('overlayNote').hidden = !overlayWin;
}

const modeSelect = $('mode');
modeSelect.value = mode;
modeSelect.onchange = () => {
  mode = modeSelect.value;
  try { localStorage.setItem(MODE_KEY, JSON.stringify(mode)); } catch {}
  if (mode !== 'overlay') overlayWin?.close();
  updateModeUi();
};
$('btnOverlay').onclick = () => {
  if (overlayWin) overlayWin.close();
  else openOverlay();
};
const scanLeftSelect = $('scanLeft');
scanLeftSelect.value = String(scanLeft);
scanLeftSelect.onchange = () => {
  const next = Number(scanLeftSelect.value);
  if (!SCAN_LEFT_OPTIONS.includes(next) || scanLeft === next) return;
  scanLeft = next;
  try { localStorage.setItem(SCAN_LEFT_KEY, String(scanLeft)); } catch {}
  hover = null; hoverSig = '';
  resetScan();
};
const scanPicker = $('scanBoxPicker');
const scanPreview = $('scanPreview');
const scanPreviewCtx = scanPreview.getContext('2d');
let scanCorner = null;
let scanPreviewReady = false;
let scanPreviewTime = -Infinity;
function drawScanPreview(src, width, height, now) {
  if (!scanPicker.open || now - scanPreviewTime < 120) return;
  scanPreviewTime = now;
  scanPreview.width = Math.min(840, width);
  scanPreview.height = Math.max(1, Math.round(height * scanPreview.width / width));
  scanPreviewCtx.drawImage(src, 0, 0, scanPreview.width, scanPreview.height);
  if (!scanPreviewReady) {
    scanPreviewReady = true;
    $('scanBoxStatus').textContent = tr(selectedScanBox() ? 'scan.saved' : 'scan.first');
  }
  const box = selectedScanBox();
  if (box && !scanCorner) {
    scanPreviewCtx.strokeStyle = '#ffc22b';
    scanPreviewCtx.lineWidth = 2;
    scanPreviewCtx.strokeRect(box[0] * scanPreview.width, box[1] * scanPreview.height,
      (box[2] - box[0]) * scanPreview.width, (box[3] - box[1]) * scanPreview.height);
  }
  if (scanCorner) {
    scanPreviewCtx.fillStyle = '#ffc22b';
    scanPreviewCtx.fillRect(scanCorner[0] * scanPreview.width - 3, scanCorner[1] * scanPreview.height - 3, 6, 6);
  }
}
function saveScanBox(box) {
  const type = scanFrameType();
  if (box) scanBoxes[type] = box; else delete scanBoxes[type];
  try { localStorage.setItem(SCAN_BOX_KEY, JSON.stringify(scanBoxes)); } catch {}
  scanLeftSelect.disabled = frameCropped || !!box;
  cursorHist = [];
  hover = null; hoverSig = '';
  resetScan();
}
scanPreview.onclick = event => {
  if (!scanPreviewReady) return;
  const r = scanPreview.getBoundingClientRect();
  const point = [(event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height]
    .map(n => Math.min(1, Math.max(0, n)));
  if (!scanCorner) {
    scanCorner = point;
    $('scanBoxStatus').textContent = tr('scan.second');
    return;
  }
  const [left, top] = scanCorner;
  scanCorner = null;
  if (point[0] - left < 0.05 || point[1] - top < 0.05) {
    $('scanBoxStatus').textContent = tr('scan.small');
    return;
  }
  saveScanBox([left, top, ...point]);
  $('scanBoxStatus').textContent = tr('scan.saved');
};
$('scanBoxClear').onclick = () => {
  scanCorner = null;
  saveScanBox(null);
  $('scanBoxStatus').textContent = tr(scanPreviewReady ? 'scan.first' : 'scan.wait');
};
updateScanCropUi();

// Payback settings: purchases per raid (the best-buys count) and the item value basis
const buysSelect = $('buysPerRaid'), valueSelect = $('valueBasis');
buysSelect.value = String(buysPerRaid);
valueSelect.value = valueBasis;
buysSelect.onchange = () => { buysPerRaid = +buysSelect.value || 2; try { localStorage.setItem(BUYS_KEY, JSON.stringify(buysPerRaid)); } catch {} drawMap(); };
valueSelect.onchange = () => { valueBasis = valueSelect.value; try { localStorage.setItem(VALUE_KEY, JSON.stringify(valueBasis)); } catch {} drawMap(); };
const alertBox = $('alertOn');
alertBox.checked = alertOn;
alertBox.onchange = () => { alertOn = alertBox.checked; try { localStorage.setItem(ALERT_KEY, JSON.stringify(alertOn)); } catch {} };
const gameLangBox = $('gameLang');
gameLangBox.value = ['auto', 'eng', 'rus'].includes(gameLang.choice) ? gameLang.choice : 'auto';
gameLangBox.onchange = () => { gameLang.choice = gameLangBox.value; langStats = {}; saveGameLang(); applyGameLang(); };
applyGameLang();
updateModeUi();

// UI language: on change, everything with text is redrawn
const langSelect = $('lang');
langSelect.value = I18n.lang;
langSelect.onchange = () => {
  I18n.setLang(langSelect.value);
  renderStatus();
  if (overlayWin) {
    overlayWin.document.documentElement.lang = I18n.lang;
    I18n.apply(overlayWin.document);
  }
  syncLabels(); renderProfiles(); renderSounds(); updateStage(); drawMap();
};

// Window controls are provided by Tauri in the desktop app.
if (APP) {
  document.body.classList.add('app');
  const win = window.__TAURI__.window.getCurrentWindow();
  $('appUpdates').hidden = false;
  $('btnCheckUpdate').onclick = () => {
    if (stream) stop();
    mirrorUserData();
    location.href = 'http://tauri.localhost/index.html?updates=1';
  };
  $('winMin').onclick = () => {
    overlayWin?.close();
    win.minimize();
  };
  $('winMax').onclick = () => win.toggleMaximize();
  $('winClose').onclick = () => { if (stream) stop(); win.close(); };
}
fetch('version.json', { cache: 'no-cache' })
  .then(response => response.ok ? response.json() : null)
  .then(meta => { if (meta?.version) $('appVersion').textContent = 'v' + meta.version; })
  .catch(() => {});
// Two views: Catch (at the merchant) and Setup (everything else)
const VIEW_KEY = 'abi-mh-view-v1';
const VIEWS = [['tabCatch', 'viewCatch'], ['tabSetup', 'viewSetup']];
function showView(view) {
  for (const [tab, panel] of VIEWS) {
    const on = panel === view;
    $(tab).classList.toggle('tab-active', on);
    $(tab).setAttribute('aria-selected', String(on));
    $(tab).tabIndex = on ? 0 : -1;
    $(panel).hidden = !on;
  }
  try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch {}
}
for (const [tab, panel] of VIEWS) $(tab).onclick = () => showView(panel);
$('views').addEventListener('keydown', e => {
  const i = VIEWS.findIndex(([tab]) => tab === document.activeElement.id);
  if (i < 0) return;
  let next;
  if (e.key === 'ArrowRight') next = (i + 1) % VIEWS.length;
  else if (e.key === 'ArrowLeft') next = (i + VIEWS.length - 1) % VIEWS.length;
  else if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = VIEWS.length - 1;
  else return;
  e.preventDefault();
  const [tab, panel] = VIEWS[next];
  showView(panel);
  $(tab).focus();
});
showView(VIEWS.some(([, v]) => v === loadJson(VIEW_KEY, '')) ? loadJson(VIEW_KEY, '') : 'viewCatch');


hydrateIcons();
I18n.apply();
renderStatus();
syncLabels();
renderProfiles();
renderSounds();
try {
  OLD_PURCHASE_KEYS.forEach(k => localStorage.removeItem(k));
  OLD_CARGO_FILTER_KEYS.forEach(k => localStorage.removeItem(k));
} catch {}
loadBase();
autoLoadLibrary();
updateStage();
drawMap();
try { localStorage.removeItem(OLD_REGION_KEY); } catch {}
