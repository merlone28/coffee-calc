import { ICON, ROAST, fmt, roastNote } from './core.js';
import { cToF, isF, isOz, massForInput, massFromInput } from './units.js';
import { METHODS } from './data/methods.js';
import { RECIPES, activeRecipe } from './data/recipes.js';
import { mDesc, mHint, mLang, mPresetLabel, mSpecsOf, mType, stepsFor, t } from './i18n.js';
import { $, applyLang, changeRatio, getVals, ratioRange, renderRoastButtons, renderTabs, save, state, validDose, waterFor } from './app.js';
import { renderGrinder } from './grinder.js';

export function render() {
  renderTabs();
  renderRoastButtons();
  const key = state.method;
  const m = METHODS[key];
  const v = getVals(key);

  $('mName').textContent = m.name;
  $('mType').textContent = mType(key);
  $('mDesc').textContent = mDesc(key);

  // Ricette celebri
  const recs = RECIPES[key] || [];
  const recipe = activeRecipe(key);
  const rBlock = $('recipesBlock');
  if (recs.length) {
    const lang = mLang();
    $('recipesLabel').textContent = t('recipesLabel');
    $('recipeChips').innerHTML =
      `<button class="recipe-chip ${!recipe ? 'active' : ''}" data-r="">${t('recipeClassic')}</button>` +
      recs.map(r => `<button class="recipe-chip ${recipe?.id === r.id ? 'active' : ''}" data-r="${r.id}">${r.chip}</button>`).join('');
    $('recipeChips').querySelectorAll('.recipe-chip').forEach(b => b.addEventListener('click', () => {
      const vv = getVals(key);
      if (!b.dataset.r) {
        delete vv.recipe; delete vv.temp;
        vv.dose = m.dose;
        vv.ratio = ratioRange(key).ratio;
      } else {
        const r = recs.find(x => x.id === b.dataset.r);
        vv.recipe = r.id; vv.dose = r.dose; vv.ratio = r.ratio;
        if (r.temp != null) vv.temp = r.temp; else delete vv.temp;
        if (r.cbMode) state.cbMode = r.cbMode;
      }
      save(); render();
    }));
    const rd = $('recipeDesc');
    if (recipe) {
      rd.innerHTML = `<b>${recipe.title[lang]}</b> — ${recipe.author}, ${recipe.cred[lang]}. ${recipe.desc[lang]}`;
      rd.classList.remove('hidden');
    } else rd.classList.add('hidden');
    rBlock.style.display = '';
  } else rBlock.style.display = 'none';

  // Tostatura: aggiusta temperatura consigliata + tip
  const note = roastNote(state.roast || 'medium');
  const tipEl = $('roastTip');
  if (note && !m.coldbrew) { tipEl.textContent = note; tipEl.classList.remove('hidden'); }
  else tipEl.classList.add('hidden');

  // Scala macinatura (le ricette possono avere la propria)
  const grindLevel = recipe?.grind || m.grind;
  $('grindDots').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(i =>
    `<span class="grind-dot ${i === grindLevel ? 'active' : ''}"></span>`
  ).join('');

  // Cold brew toggle
  const cbT = $('cbToggle');
  if (m.coldbrew) {
    cbT.style.display = 'flex';
    cbT.querySelectorAll('.toggle').forEach(b => {
      b.classList.toggle('active', b.dataset.cb === state.cbMode);
      b.onclick = () => {
        const vv = getVals(key);
        if (state.cbMode === b.dataset.cb) return;
        if (!changeRatio(vv, b.dataset.cb === 'conc' ? m.ratio : 14)) return;
        state.cbMode = b.dataset.cb;
        delete vv.recipe; // cambiando modalità si torna alla ricetta classica
        save(); render();
      };
    });
  } else cbT.style.display = 'none';

  // Ratio slider bounds (cold brew RTD has its own range)
  const { min, max } = ratioRange(key);
  const sl = $('ratioSlider');
  sl.min = min; sl.max = max;
  sl.value = v.ratio;
  $('ratioHint').textContent = m.coldbrew && state.cbMode === 'rtd' ? t('rtdHint') : mHint(key);

  // Temperatura acqua (solo metodi a caldo, range adattato alla tostatura)
  const tempRow = $('tempRow');
  if (m.temp) {
    const tDelta = ROAST[state.roast || 'medium'].tempDelta;
    const tmin = m.temp[0] + tDelta, tmax = m.temp[1] + tDelta;
    if (v.temp == null) v.temp = Math.round((tmin + tmax) / 2);
    const ts = $('tempSlider');
    // Una ricetta può prescrivere una temperatura fuori dalla fascia consigliata.
    ts.min = Math.min(tmin, recipe?.temp ?? tmin);
    ts.max = Math.max(tmax, recipe?.temp ?? tmax);
    v.temp = Math.max(+ts.min, Math.min(+ts.max, v.temp));
    ts.value = v.temp;
    $('tempVal').textContent = v.temp + ' °C';
    $('tempHint').textContent = t('tempRange')(tmin, tmax);
    tempRow.style.display = '';
  } else {
    tempRow.style.display = 'none';
  }

  setMassInputs();
  $('doseLabel').textContent = t(m.waterDriven ? 'doseLabelWD' : 'doseLabel');
  $('waterLabel').textContent = t(m.waterDriven ? 'waterLabelWD' : 'waterLabel');

  // Presets
  $('mPresets').innerHTML = m.presets.map((p, i) =>
    `<button class="preset" data-i="${i}">${mPresetLabel(key, i)}</button>`).join('');
  $('mPresets').querySelectorAll('.preset').forEach(b =>
    b.addEventListener('click', () => {
      const p = m.presets[+b.dataset.i];
      const vv = getVals(key);
      vv.dose = p.water / vv.ratio;
      vv.fixed = 'water';
      save(); render();
    })
  );

  renderSpecs(key, v.temp);
  renderOutputs();
  const creditEl = $('recipeCredit');
  if (recipe) {
    creditEl.textContent = `${recipe.title[mLang()]} — ${t('recipeBy')} ${recipe.author}`;
    creditEl.classList.remove('hidden');
  } else creditEl.classList.add('hidden');

  // Timer button label
  $('openTimerBtn').textContent = m.coldbrew ? t('timerBtnColdbrew')
    : (key === 'moka' ? t('timerBtnMoka') : t('timerBtnDefault'));

  // Macinino selezionato: click di partenza e guida
  renderGrinder();
}

function renderSpecs(key, temp) {
  $('mSpecs').innerHTML = Object.entries(mSpecsOf(key, temp)).map(([label, val]) =>
    `<span class="spec"><b>${label}:</b> ${val}</span>`).join('');
}

// Limiti e passo dei campi dose/acqua nell'unità corrente (min/step in HTML sono in grammi)
function setMassInputs() {
  const dose = $('doseInput'), water = $('waterInput');
  if (isOz()) {
    dose.min = water.min = 0.01;
    dose.step = water.step = 0.01;
  } else {
    dose.min = water.min = 0.1;
    dose.step = water.step = 0.1;
  }
}

function buildBanner(m, v, water) {
  let banner = `
    <div class="rb-item"><div class="rb-val">${fmt(v.dose)} g</div><div class="rb-lab">${t('rbCoffee')}</div></div>
    <div class="rb-item"><div class="rb-val">${fmt(water)} g</div><div class="rb-lab">${t('rbWater')}</div></div>
    <div class="rb-item rb-hero"><div class="rb-val">1:${v.ratio}</div><div class="rb-lab">${t('rbRatio')}</div></div>`;
  if (m.temp && v.temp != null) {
    banner += `<div class="rb-item"><div class="rb-val">${isF() ? Math.round(cToF(v.temp)) : v.temp}°</div><div class="rb-lab">${t('rbTemp')}</div></div>`;
  }
  if (m.coldbrew && state.cbMode === 'conc') {
    banner += `<div class="rb-item"><div class="rb-val">~${Math.round(water * 2 * 0.85)} g</div><div class="rb-lab">${t('rbFinalDrink')}</div></div>`;
  } else if (!m.waterDriven && !m.coldbrew) {
    const cups = Math.max(1, Math.round(water / 200));
    banner += `<div class="rb-item"><div class="rb-val">~${cups}</div><div class="rb-lab">${t('rbCups')}</div></div>`;
  }
  return banner;
}

// Lighter re-render that doesn't rebuild inputs being typed into
function renderOutputs(editing) {
  const key = state.method;
  const m = METHODS[key];
  const v = getVals(key);
  const water = waterFor(v);
  $('ratioVal').textContent = '1 : ' + v.ratio;
  if (editing !== 'dose') $('doseInput').value = massForInput(v.dose);
  if (editing !== 'water') $('waterInput').value = massForInput(water);
  document.querySelectorAll('[name="fixed"]').forEach(input => input.checked = input.value === v.fixed);
  $('mPresets').querySelectorAll('button').forEach(b => {
    b.classList.toggle('active', m.presets[b.dataset.i].water === water);
  });

  $('resultBanner').innerHTML = buildBanner(m, v, water);
  $('mSteps').innerHTML = stepsFor(key, v.dose, water).map(s => `<li>${s}</li>`).join('');
}

// Tema chiaro/scuro
export function applyTheme() {
  const th = state.theme || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = th;
  $('themeBtn').innerHTML = th === 'dark' ? ICON.sun : ICON.moon;
  $('themeBtn').title = t('themeTitle');
}

export function initRender() {
  for (const field of ['dose', 'water']) {
    const input = $(field + 'Input');
    input.addEventListener('input', () => {
      const v = getVals(state.method);
      const grams = massFromInput(input.valueAsNumber);
      const dose = field === 'water' ? grams / v.ratio : grams;
      if (!validDose(dose, v.ratio)) {
        input.setAttribute('aria-invalid', 'true');
        return;
      }
      input.removeAttribute('aria-invalid');
      v.dose = dose;
      v.fixed = field;
      save(); renderOutputs(field);
    });
    input.addEventListener('blur', () => {
      input.removeAttribute('aria-invalid');
      renderOutputs();
    });
  }
  document.querySelectorAll('[name="fixed"]').forEach(input => {
    input.addEventListener('change', () => {
      getVals(state.method).fixed = input.value;
      save();
    });
  });
  $('ratioSlider').addEventListener('input', () => {
    const v = getVals(state.method);
    if (!changeRatio(v, $('ratioSlider').valueAsNumber)) {
      $('ratioSlider').value = v.ratio;
      return;
    }
    save(); renderOutputs();
  });
  $('tempSlider').addEventListener('input', () => {
    const v = getVals(state.method);
    v.temp = parseInt($('tempSlider').value, 10);
    $('tempVal').textContent = v.temp + ' °C';
    renderSpecs(state.method, v.temp);
    save(); renderOutputs();
  });
  $('themeBtn').addEventListener('click', () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  });
  applyTheme();
  // Lingua
  $('langBtn').addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'it' : 'en';
    save();
    applyLang();
  });
}
