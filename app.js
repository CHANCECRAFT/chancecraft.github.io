(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const cover = document.querySelector('.brand');
  const logo = cover.querySelector('.brand-mark');
  const coverCopy = cover.querySelector('.cover-copy');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  function positionLogo() {
    frame = 0;
    const height = cover.offsetHeight;
    const bar = parseFloat(getComputedStyle(cover).getPropertyValue('--bar'));
    const progress = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / (height - bar)));
    const fullHeight = logo.offsetHeight;
    const endScale = Math.min(1, (bar - 16) / fullHeight);
    const copyTop = coverCopy.offsetTop;
    const offset = Math.max(0, height - 8 - (copyTop + fullHeight) / 2);
    coverCopy.style.opacity = Math.max(0, 1 - progress * 3);
    coverCopy.style.visibility = progress < 1 / 3 ? 'visible' : 'hidden';
    logo.style.setProperty('--logo-offset', -offset * (1 - progress) + 'px');
    logo.style.setProperty('--logo-scale', 1 - progress * (1 - endScale));
  }
  function scheduleLogo() {
    if (!frame) frame = requestAnimationFrame(positionLogo);
  }
  window.addEventListener('scroll', scheduleLogo, {passive: true});
  window.addEventListener('resize', scheduleLogo);
  reducedMotion.addEventListener('change', scheduleLogo);
  new ResizeObserver(scheduleLogo).observe(coverCopy);
  positionLogo();

  const choices = [...el('modes').querySelectorAll('input')];
  const languages = ['zh-Hant', 'en', 'ja', 'ko'];
  const modes = choices.map(input => input.value);
  let lang = 'zh-Hant';
  let visits = [];
  let selected = null;
  let dataset = null;
  let status = 'loading';
  let stationsById = new Map();
  let stationsByName = new Map();

  try {
    const saved = localStorage.getItem('chancecraft-lang');
    if (languages.includes(saved)) lang = saved;
    const items = JSON.parse(localStorage.getItem('lost-kh-v1') || '[]');
    if (Array.isArray(items)) {
      visits = items.filter(v => v && typeof v.name === 'string' && typeof v.type === 'string');
    }
  } catch { /* The draw also works with browser storage disabled. */ }

  const t = key => strings[key]?.[languages.indexOf(lang)] || key;
  function displayName(station) {
    const names = station.names || {};
    const order = {en:['En'], ja:['Ja','En'], ko:['Ko','En'], 'zh-Hant':['Zh_tw']}[lang];
    return order.map(key => names[key]).find(Boolean) || station.name;
  }
  function legacyKey(station) {
    return station.type + ':' + station.name;
  }
  function resolveVisit(v) {
    if (stationsById.has(v.id)) return stationsById.get(v.id);
    const matches = stationsByName.get(legacyKey(v));
    // Historical name-only records can map to one destination unambiguously.
    if ((!v.id || v.id === legacyKey(v)) && matches?.length === 1) return matches[0];
    return v;
  }
  function visitedIds() {
    return new Set(visits.map(v => resolveVisit(v).id));
  }
  function pool() {
    const enabled = new Set(choices.filter(c => c.checked).map(c => c.value));
    const visited = el('exclude').checked ? visitedIds() : new Set();
    return (dataset?.stations || []).filter(s => enabled.has(s.type) && !visited.has(s.id));
  }
  function pick(list) {
    const n = list.length;
    if (!window.crypto?.getRandomValues) return list[Math.floor(Math.random() * n)];
    const sample = new Uint32Array(1);
    const bound = Math.floor(4294967296 / n) * n;
    do { window.crypto.getRandomValues(sample); } while (sample[0] >= bound);
    return list[sample[0] % n];
  }
  function showSelection() {
    el('type').textContent = selected ? t(selected.type) : t('unknown');
    el('station').textContent = selected ? displayName(selected) : t('start');
    el('actions').hidden = !selected;
    el('services').hidden = !selected?.routes?.length;
    el('services').textContent = selected?.routes ? t('services') + ' · ' + selected.routes.join(' / ') : '';
    el('visit').hidden = !selected;
    if (selected) {
      el('map').href = 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(selected.lat + ',' + selected.lon);
      const visited = visitedIds().has(selected.id);
      el('visit').dataset.visited = String(visited);
      el('visit').textContent = t(visited ? 'undoVisit' : 'visit');
    }
  }
  function refresh() {
    const count = pool().length;
    el('count').textContent = t('count').replace('{n}', count.toLocaleString(lang));
    el('draw').disabled = count === 0;
    showSelection();
  }
  function historyText(visit) {
    return [visit.date, t(visit.type), displayName(resolveVisit(visit))].join(' ｜ ');
  }
  function renderHistory() {
    el('history').replaceChildren();
    if (!visits.length) el('history').textContent = t('empty');
    for (const v of visits) {
      const line = document.createElement('p');
      line.textContent = historyText(v);
      const row = document.createElement('div');
      row.className = 'history-row';
      const remove = document.createElement('button');
      remove.className = 'secondary';
      remove.textContent = t('removeVisit');
      remove.setAttribute('aria-label', t('removeVisit') + ' · ' + historyText(v));
      remove.onclick = () => {
        const index = visits.indexOf(v);
        visits = visits.filter(item => item !== v);
        saveVisits();
        const remaining = el('history').querySelectorAll('button');
        (remaining[Math.min(index, remaining.length - 1)] || el('export')).focus();
      };
      row.append(line, remove);
      el('history').append(row);
    }
  }
  function translate() {
    document.documentElement.lang = lang;
    el('languagePicker').value = lang;
    document.querySelectorAll('[data-msg]').forEach(n => { n.textContent = t(n.dataset.msg); });
    document.title = t('title') + ' | CHANCECRAFT';
    el('status').textContent = t(status);
    el('coverage').replaceChildren();
    if (dataset) {
      el('asOf').textContent = t('asOf') + ' · ' + dataset.asOf;
      const list = document.createElement('ul');
      list.className = 'scope-list';
      for (const mode of modes) {
        const item = document.createElement('li');
        const included = dataset.counts[mode], total = dataset.coverage[mode];
        item.textContent = t(mode) + ' · ' + included.toLocaleString(lang) + ' / ' +
          (total ? total.toLocaleString(lang) + ' (' + Math.round(included * 100 / total) + '%)' : t('unknownCoverage'));
        list.append(item);
      }
      el('coverage').append(t('coverageText'), list);
    }
    renderHistory();
    refresh();
  }

  choices.forEach(c => { c.onchange = () => {
    if (selected && !choices.some(x => x.value === selected.type && x.checked)) selected = null;
    refresh();
  }; });
  el('exclude').onchange = refresh;
  el('languagePicker').onchange = e => {
    lang = e.target.value;
    try { localStorage.setItem('chancecraft-lang', lang); } catch { /* optional */ }
    translate();
  };
  el('draw').onclick = () => {
    const candidates = pool();
    if (!candidates.length) return;
    selected = pick(candidates);
    showSelection();
  };
  function saveVisits() {
    try { localStorage.setItem('lost-kh-v1', JSON.stringify(visits)); } catch { alert(t('saveFailed')); }
    renderHistory();
    refresh();
  }
  el('visit').onclick = () => {
    if (!selected) return;
    if (visitedIds().has(selected.id)) {
      visits = visits.filter(v => resolveVisit(v).id !== selected.id);
    } else {
      const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Taipei'}).format(new Date());
      visits.unshift({id:selected.id, type:selected.type, name:selected.name, names:selected.names, date});
    }
    saveVisits();
  };
  async function share(text) {
    try {
      if (navigator.share) { await navigator.share({text}); return; }
      await navigator.clipboard.writeText(text);
      el('status').textContent = t('copied');
    } catch (error) {
      if (error.name !== 'AbortError') prompt(t('copy'), text);
    }
  }
  el('share').onclick = () => selected && share(t('trip') + ' · ' + displayName(selected) +
    ' (' + t(selected.type) + ')\n#偶然製造 #LostInMyHometown\nhttps://chancecraft.github.io/');
  el('invite').onclick = () => share(t('join') + '\nhttps://chancecraft.github.io/');
  el('export').onclick = () => {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([visits.map(historyText).join('\n')], {type:'text/plain;charset=utf-8'}));
    link.href = url; link.download = 'lost-in-kaohsiung.txt'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  window.chancecraftSelection = () => selected ? displayName(selected) : '';
  translate();
  fetch('data/stations.json').then(async response => {
    if (!response.ok) throw Error('Missing snapshot');
    const d = await response.json();
    if (d.schemaVersion !== 1 || !Array.isArray(d.stations) || !d.coverage || !d.counts || !d.asOf)
      throw Error('Invalid snapshot');
    const byId = new Map(), byName = new Map(), counts = Object.fromEntries(modes.map(m => [m, 0]));
    for (const s of d.stations) {
      if (!modes.includes(s.type) || !s.id || !s.name || !s.evidence || byId.has(s.id) ||
          !Number.isFinite(s.lat) || !Number.isFinite(s.lon) ||
          s.lat < 22 || s.lat > 24 || s.lon < 120 || s.lon > 121.5) throw Error('Invalid station');
      byId.set(s.id, s);
      const key = legacyKey(s);
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push(s);
      counts[s.type]++;
    }
    if (modes.some(mode => counts[mode] !== d.counts[mode])) throw Error('Station count mismatch');
    dataset = d; stationsById = byId; stationsByName = byName; status = 'ready';
    choices.forEach(c => { c.disabled = !counts[c.value]; c.checked = !c.disabled; });
    translate();
  }).catch(() => { status = 'failed'; translate(); });
})();
