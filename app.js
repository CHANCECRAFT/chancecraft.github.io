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

  let pendingVisit=null, journalReady=false;
  try { const saved=localStorage.getItem('chancecraft-lang'); if (languages.includes(saved)) lang=saved; } catch {}
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('chancecraft-journal') : null;
  if (channel) channel.onmessage = () => { if (journalReady) reloadVisits().catch(reportError); };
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
    el('again').hidden = !selected || !visitedIds().has(selected.id);
    if (selected) {
      el('map').href = 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(selected.lat + ',' + selected.lon);
      const visited = visitedIds().has(selected.id);
      el('visit').disabled = !journalReady;
      el('visit').dataset.visited = String(Boolean(visited));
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
    const time=visit.order>0 ? ' '+new Intl.DateTimeFormat(lang,{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Taipei',hourCycle:'h23'}).format(visit.order) : '';
    return [visit.date+time, t(visit.type), displayName(resolveVisit(visit))].join(' ｜ ');
  }
  function coordinates(v) {
    if (Number.isFinite(v.lat) && Number.isFinite(v.lon)) return v;
    return resolveVisit(v);
  }
  let thumbs = [];
  function renderHistory() {
    thumbs.forEach(URL.revokeObjectURL); thumbs = [];
    el('mapTrip').disabled=!visits.some(v=>Number.isFinite(coordinates(v).lat));
    el('export').disabled = !journalReady || !visits.length;
    el('restore').disabled = !journalReady;
    el('history').replaceChildren();
    const shown = [...visits].reverse();
    if (!shown.length) el('history').textContent = t('empty');
    for (const [index,v] of shown.entries()) {
      const line = document.createElement('p');
      line.textContent = ((shown.length-index)+'. ') + historyText(v);
      const pos = coordinates(v), map = document.createElement('a');
      const query = Number.isFinite(pos.lat) && Number.isFinite(pos.lon) ? pos.lat+','+pos.lon : v.name+' 高雄';
      map.href = 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);
      map.target='_blank'; map.rel='noopener'; map.textContent=t('map');
      line.append(document.createElement('br'),map);
      const row = document.createElement('div');
      row.className = 'history-row';
      const remove = document.createElement('button');
      remove.className = 'secondary';
      remove.textContent = t('removeVisit');
      remove.setAttribute('aria-label', t('removeVisit') + ' · ' + historyText(v));
      remove.onclick=()=>removeVisit(v);
      row.append(line,remove);
      const album=document.createElement('details'), summary=document.createElement('summary');
      summary.textContent=t('photos')+' ('+(v.photos || []).length+')';
      const gallery=document.createElement('div'); gallery.className='photo-grid';
      album.ontoggle=()=>{
        if (!album.open || gallery.childElementCount) return;
        for (const [n,p] of (v.photos || []).entries()) {
          const img=new Image(), link=document.createElement('a');
          img.src=URL.createObjectURL(p.blob); thumbs.push(img.src); img.loading='lazy'; img.alt=v.name+' '+(n+1);
          link.href=img.src; link.target='_blank'; link.rel='noopener'; link.append(img); gallery.append(link);
        }
      };
      const add=document.createElement('button'); add.className='secondary'; add.textContent=t('addPhotos');
      add.onclick=()=>pickPhotos({key:v.key}); album.append(summary,gallery,add); row.append(album);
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
  function reportError(error) { console.error('Journal operation failed:',error?.name,error?.message); el('journalStatus').textContent=t('journalError'); alert(t('journalError')); }
  async function reloadVisits() { visits=await journal.read(); renderHistory(); refresh(); }
  async function edit(operation) {
    try { await operation(); await reloadVisits(); channel?.postMessage('changed'); } catch (err) { reportError(err); }
  }
  function removeVisit(v) {
    if (!v.photos?.length || confirm(t('confirmRemove'))) edit(()=>journal.remove([v.key]));
  }
  function download(blob,name) {
    const link=document.createElement('a'), url=URL.createObjectURL(blob);
    link.href=url; link.download=name; link.click(); setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function pickPhotos(target) {
    pendingVisit=target; el('visitPhoto').value=''; el('visitPhoto').click();
  }
  el('visit').onclick=()=>{
    if (!selected || !journalReady) return;
    const prior=visits.filter(v=>resolveVisit(v).id===selected.id).pop();
    if (prior) removeVisit(prior); else pickPhotos({station:selected});
  };
  el('again').onclick=()=>{ if(selected && journalReady) pickPhotos({station:selected}); };
  el('visitPhoto').onchange=async e=>{
    const files=Array.from(e.target.files), target=pendingVisit, now=Date.now();
    if (!files.length || !target) return;
    pendingVisit=null;
    await edit(async()=>{
      const photos=[];
      for (const file of files) photos.push({id:crypto.randomUUID(),blob:await journal.photograph(file)});
      if (target.key) await journal.append(target.key,photos);
      else {
        const s=target.station,date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(now);
        await journal.add({key:crypto.randomUUID(),id:s.id,type:s.type,name:s.name,names:s.names || {},
          lat:s.lat,lon:s.lon,date,order:now,photos});
      }
      navigator.storage?.persist?.().catch(()=>{});
    });
  };
  const drawer = el('drawer');
  el('openMenu').onclick = () => drawer.showModal();
  drawer.onclick = event => {
    if (event.target === drawer && event.clientX > drawer.getBoundingClientRect().right) drawer.close();
  };
  el('share').onclick = () => {
    el('useStop').click();
    el('studioShare').click();
    el('studio').scrollIntoView();
  };
  el('export').onclick=async()=>{
    try { const rows=await journal.read(); download(await journal.archive(rows,historyText,makeMap(rows)),'chancecraft-journeys.zip'); }
    catch (err) { reportError(err); }
  };
  el('restore').onclick=()=>{ el('journalStatus').textContent=''; el('backupFile').value=''; el('backupFile').click(); };
  el('backupFile').onchange=async e=>{
    const file=e.target.files[0]; if (!file) return;
    await edit(async()=>{ await journal.restore(file);
      el('journalStatus').textContent=t('restored');
    });
  };
  function makeMap(rows) {
    const xml=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
    const parts=[], segments=[]; let segment=[];
    rows.forEach((v,i)=>{
      const p=coordinates(v);
      if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) { segments.push(segment); segment=[]; return; }
      const coord=p.lon+','+p.lat+',0'; segment.push(coord);
      parts.push('<Placemark><name>'+xml((i+1)+'. '+v.name)+'</name><description>'+xml(historyText(v))+'</description><Point><coordinates>'+coord+'</coordinates></Point></Placemark>');
    });
    segments.push(segment);
    for (const line of segments) if (line.length>1) parts.push('<Placemark><name>'+xml(t('history'))+'</name><LineString><coordinates>'+line.join(' ')+'</coordinates></LineString></Placemark>');
    const kml='<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>'+xml(t('history'))+'</name>'+parts.join('')+'</Document></kml>';
    return kml;
  }
  el('mapTrip').onclick=()=>download(new Blob([makeMap(visits)],{type:'application/vnd.google-earth.kml+xml'}),'chancecraft-footsteps.kml');

  window.chancecraftSelection = () => selected ? displayName(selected) : '';
  async function openJournal() {
    try {
      await journal.open(resolveVisit); visits=await journal.read(); journalReady=true;
    } catch { el('journalStatus').textContent=t('journalError'); }
  }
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
    dataset = d; stationsById = byId; stationsByName = byName;
    await openJournal();
    status = 'ready';
    choices.forEach(c => { c.disabled = !counts[c.value]; c.checked = !c.disabled; });
    translate();
  }).catch(async () => { status = 'failed'; await openJournal(); translate(); });
})();
