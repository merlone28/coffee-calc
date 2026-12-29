import { ROAST } from './core.js';
import { isCustom, updateUnitsBtn } from './units.js';
import { LS_KEY, METHODS, ORDER } from './data/methods.js';
import { RECIPES, activeRecipe } from './data/recipes.js';
import { t } from './i18n.js';
import { applyTheme, render } from './render.js';
import { updateBellIcon } from './notify.js';
import { compareMode, renderDiary } from './diary.js';

// Nomi accessibili: data-aria -> aria-label tradotto; title -> aria-label per i pulsanti solo-icona
function syncAria() {
  document.querySelectorAll('[data-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.aria)));
  document.querySelectorAll('#diaryStars button').forEach(b => b.setAttribute('aria-label', b.dataset.v + ' ' + t('ariaStar')));
  document.querySelectorAll('button[title]').forEach(el => {
    if (!el.hasAttribute('data-aria') && el.title) el.setAttribute('aria-label', el.title);
  });
}

export function applyLang() {
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'it';
  syncAria();
  document.title = t('appTitle');
  $('langBtn').textContent = state.lang === 'en' ? 'EN' : 'IT';
  $('langBtn').title = t('langTitle');
  $('appTitle').textContent = t('appTitle');
  $('appSubtitle').textContent = t('appSubtitle');
  $('roastRowLabel').textContent = t('roastRowLabel');
  $('roastedOnLabel').textContent = t('roastedOnLabel');
  const rl = document.querySelector('.roast-btn[data-r="light"]'); if (rl) rl.textContent = t('roastLight');
  const rm = document.querySelector('.roast-btn[data-r="medium"]'); if (rm) rm.textContent = t('roastMedium');
  const rd = document.querySelector('.roast-btn[data-r="dark"]'); if (rd) rd.textContent = t('roastDark');
  $('methodEyebrow').textContent = t('methodEyebrow');
  $('tempLabelText').textContent = t('tempLabel');
  $('grindLabel').textContent = t('grindLabel');
  $('grindFineLabel').textContent = t('grindFine');
  $('grindCoarseLabel').textContent = t('grindCoarse');
  const cc = document.querySelector('.toggle[data-cb="conc"]'); if (cc) cc.textContent = t('cbConc');
  const cr = document.querySelector('.toggle[data-cb="rtd"]'); if (cr) cr.textContent = t('cbRtd');
  $('doseWaterEyebrow').textContent = t('doseWaterEyebrow');
  $('ratioLabelText').textContent = t('ratioLabelText');
  $('fixedLabel').textContent = t('fixedLabel');
  $('fixedDose').textContent = t('rbCoffee');
  $('fixedWater').textContent = t('rbWater');
  $('resultEyebrow').textContent = t('resultEyebrow');
  $('shareBtn').textContent = t('shareLinkBtn');
  $('shareImageBtn').textContent = t('shareImageBtn');
  $('procedureEyebrow').textContent = t('procedureEyebrow');
  $('waterQualityTitle').textContent = t('waterQualityTitle');
  $('waterTdsTitle').textContent = t('waterTdsTitle'); $('waterTdsText').textContent = t('waterTdsText');
  $('waterHardTitle').textContent = t('waterHardTitle'); $('waterHardText').textContent = t('waterHardText');
  $('waterAlkTitle').textContent = t('waterAlkTitle'); $('waterAlkText').textContent = t('waterAlkText');
  $('waterPhTitle').textContent = t('waterPhTitle'); $('waterPhText').textContent = t('waterPhText');
  $('waterNoteText').textContent = t('waterNoteText');
  $('footerText').textContent = t(isCustom() ? 'footerTextConverted' : 'footerText');
  updateUnitsBtn();
  $('diaryTitle').textContent = t('diaryTitle');
  $('diaryAddBtn').textContent = t('diaryAddBtn');
  $('diaryExportBtn').textContent = t('diaryExportBtn');
  $('diaryImportBtn').textContent = t('diaryImportBtn');
  $('diaryCompareBtn').textContent = compareMode ? t('diaryCompareCancelBtn') : t('diaryCompareBtn');
  $('diaryEmpty').textContent = t('diaryEmpty');
  $('diaryFormTitle').textContent = t('diaryFormTitle');
  $('diaryNote').placeholder = t('diaryNotePlaceholder');
  $('insightsTitle').textContent = t('insTitle');
  $('diaryShareBtn').textContent = t('diaryShareBtn');
  $('diarySaveBtn').textContent = t('diarySaveBtn');
  $('compareTitle').textContent = t('compareTitle');
  $('timerLongformStart').textContent = t('timerLongformStartBtn');
  $('timerLongformReset').textContent = t('timerLongformResetBtn');
  updateBellIcon();
  applyTheme();
  renderFreshness();
  render();
  renderDiary();
}

export const state = { method: 'v60', cbMode: 'conc', roast: 'medium', lang: 'it', units: { weight: 'g', volume: 'ml', temp: 'c' }, vals: {} };

export function ratioRange(key) {
  const m = METHODS[key];
  return m.coldbrew && state.cbMode === 'rtd'
    ? { min: 12, max: 16, ratio: 14 }
    : { min: m.min, max: m.max, ratio: m.ratio };
}

// Normalizza anche i valori di versioni precedenti, link e diario prima di calcolare l'acqua.
export function getVals(key) {
  const m = METHODS[key];
  if (!state.vals[key] || typeof state.vals[key] !== 'object' || Array.isArray(state.vals[key])) state.vals[key] = {};
  const v = state.vals[key];
  const { min, max, ratio } = ratioRange(key);
  v.ratio = Number.isFinite(v.ratio) && v.ratio > 0
    ? Math.max(min, Math.min(max, Math.round(v.ratio * 2) / 2)) : ratio;
  if (!validDose(v.dose, v.ratio)) v.dose = m.dose;
  if (!Number.isFinite(v.temp)) delete v.temp;
  if (v.fixed !== 'dose' && v.fixed !== 'water') v.fixed = m.waterDriven ? 'water' : 'dose';
  return v;
}

// Limiti compatibili con le voci accettate dal diario.
export const validDose = (dose, ratio) => Number.isFinite(dose) && dose >= 0.1 && dose <= 5000 && dose * ratio <= 50000;
// Non usare il valore arrotondato del campo come base per i successivi cambi di rapporto.
export const waterFor = v => Number((v.dose * v.ratio).toFixed(6));
export function changeRatio(v, ratio) {
  const dose = v.fixed === 'water' ? waterFor(v) / ratio : v.dose;
  if (!validDose(dose, ratio)) return false;
  v.dose = dose;
  v.ratio = ratio;
  return true;
}

export function currentBrew() {
  const method = state.method, m = METHODS[method], v = getVals(method);
  const recipe = activeRecipe(method);
  return {
    method, methodName: m.name, dose: v.dose, water: waterFor(v), ratio: v.ratio,
    fixed: v.fixed, roast: state.roast, temp: m.temp ? v.temp : undefined,
    cbMode: m.coldbrew ? state.cbMode : undefined, recipe: recipe?.id, recipeTag: recipe?.chip
  };
}

// Percorso comune per una ricetta ricevuta via link o ripresa dal diario.
export function loadBrew(brew) {
  const key = brew.method;
  if (!ORDER.includes(key)) return;
  const recipe = RECIPES[key]?.find(r => r.id === brew.recipe);
  const v = { dose: brew.dose, ratio: brew.ratio, fixed: brew.fixed };
  if (recipe) v.recipe = recipe.id;
  if (METHODS[key].coldbrew) {
    state.cbMode = recipe?.cbMode || brew.cbMode || (brew.ratio >= 12 ? 'rtd' : 'conc');
  }
  if (Object.hasOwn(ROAST, brew.roast)) state.roast = brew.roast;
  if (METHODS[key].temp && Number.isFinite(brew.temp) && brew.temp > 0) v.temp = Math.round(brew.temp);
  state.method = key;
  state.vals[key] = v;
  getVals(key);
  save();
}
export function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }

export const $ = id => document.getElementById(id);

export function renderTabs() {
  $('tabs').innerHTML = ORDER.map(k =>
    `<button class="tab ${k === state.method ? 'active' : ''}" data-m="${k}" role="tab" aria-selected="${k === state.method}">${METHODS[k].name}</button>`
  ).join('');
  $('tabs').querySelectorAll('.tab').forEach(b =>
    b.addEventListener('click', () => { state.method = b.dataset.m; save(); render(); })
  );
}

export function renderRoastButtons() {
  document.querySelectorAll('.roast-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.r === (state.roast || 'medium')));
}
export function renderFreshness() {
  const el = $('freshnessTip');
  if (!state.roastDate) { el.classList.add('hidden'); return; }
  const roastDate = new Date(state.roastDate + 'T00:00:00');
  const days = Math.floor((Date.now() - roastDate.getTime()) / 86400000);
  if (days < 0) {
    el.textContent = t('freshFuture');
    el.classList.remove('hidden');
    return;
  }
  let msg, phase, color;
  if (days <= 3) { msg = t('freshVeryRecent')(days); phase = 'degas'; color = 'var(--ink-soft)'; }
  else if (days <= 14) { msg = t('freshPeak')(days); phase = 'peak'; color = 'var(--success)'; }
  else if (days <= 21) { msg = t('freshGood')(days); phase = 'good'; color = 'var(--success)'; }
  else if (days <= 30) { msg = t('freshFading')(days); phase = 'fading'; color = 'var(--warning)'; }
  else { msg = t('freshStale')(days); phase = 'stale'; color = 'var(--danger)'; }
  const pct = Math.max(3, Math.min(100, (days / 35) * 100));
  el.innerHTML = `
    <div class="fresh-head">
      <span class="fresh-day">${t('freshDay')(days)}</span>
      <span class="fresh-phase" style="color:${color}">${t('freshPhases')[phase]}</span>
    </div>
    <div class="fresh-bar"><div class="fresh-bar-fill" style="width:${pct}%;background:${color}"></div></div>
    <div class="fresh-msg">${msg}</div>`;
  el.classList.remove('hidden');
}

// Lingua dell'interfaccia dalle preferenze del browser: la prima tra italiano e inglese
// nell'elenco; se nessuna è supportata, inglese (l'italiano resta il default solo per chi lo chiede).
export function detectLang(languages) {
  for (const l of languages || []) {
    const code = String(l).toLowerCase().split(/[-_]/)[0];
    if (code === 'it' || code === 'en') return code;
  }
  return 'en';
}

export function initApp() {
  new MutationObserver(syncAria).observe(document.body, { attributes: true, attributeFilter: ['title'], subtree: true });
  let hasSaved = false;
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY));
    if (saved && ORDER.includes(saved.method)) {
      Object.assign(state, saved);
      if (!state.vals || typeof state.vals !== 'object' || Array.isArray(state.vals)) state.vals = {};
      if (state.cbMode !== 'rtd') state.cbMode = 'conc';
      if (state.lang !== 'en') state.lang = 'it';
      if (!Object.hasOwn(ROAST, state.roast)) state.roast = 'medium';
      hasSaved = true;
    }
  } catch (e) {}
  // Prima visita: nessuna scelta salvata, quindi si parte dalla lingua del browser
  if (!hasSaved) state.lang = detectLang(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);
  // Ricetta condivisa via link (?m=v60&d=20&r=15&cb=conc)
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('lang') && (params.get('lang') === 'en' || params.get('lang') === 'it')) {
      state.lang = params.get('lang');
    }
    if (ORDER.includes(params.get('m'))) {
      loadBrew({
        method: params.get('m'), dose: Number(params.get('d')), ratio: Number(params.get('r')),
        temp: Number(params.get('tw')), recipe: params.get('rc'), roast: params.get('roast'),
        fixed: params.get('fixed'), cbMode: ['rtd', 'conc'].includes(params.get('cb')) ? params.get('cb') : null
      });
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  } catch (e) {}
  document.querySelectorAll('.roast-btn').forEach(b => b.addEventListener('click', () => {
    state.roast = b.dataset.r; save(); render();
  }));
  // ===== Data di tostatura e freschezza =====
  if (state.roastDate) $('roastDateInput').value = state.roastDate;
  $('roastDateInput').addEventListener('change', () => {
    state.roastDate = $('roastDateInput').value || null;
    save(); renderFreshness();
  });
  renderFreshness();
}
