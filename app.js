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
    updateFootprints();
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
  const footDialog=el('footprints'), footSelect=el('footSelect');
  let streetTiles=false, focusVisit=false, renderedKey=null;
  try { streetTiles=localStorage.getItem('chancecraft-street-map')==='yes'; } catch {}
  function svgNode(tag,attrs) {
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
    return node;
  }
  function mapPoint(v) {
    const {lat,lon}=coordinates(v);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const rad=Math.max(-85,Math.min(85,lat))*Math.PI/180;
    return {x:(lon+180)/360,y:(1-Math.asinh(Math.tan(rad))/Math.PI)/2};
  }
  function updateFootprints() {
    if (!footDialog.open) return;
    const old=renderedKey;
    footSelect.replaceChildren();
    visits.forEach((v,index)=>footSelect.add(new Option((index+1)+'. '+historyText(v),v.key)));
    if (visits.length) footSelect.value=visits.some(v=>v.key===old)?old:visits[visits.length-1].key;
    drawFootprints();
    if(card.open)resetCard();
  }
  function drawFootprints() {
    const svg=el('footCanvas'), idx=footSelect.selectedIndex, visit=visits[idx];
    const points=visits.map(mapPoint), chosen=points[idx], valid=points.filter(Boolean);
    renderedKey=visit?.key;
    svg.replaceChildren();
    el('footTiles').textContent=t(streetTiles?'footDisable':'footEnable');
    el('footCredit').hidden=!streetTiles || !valid.length;
    el('footFocus').disabled=!chosen; el('footFit').disabled=!valid.length;
    el('footCard').disabled=!valid.length;
    footSelect.disabled=!visit;
    el('footGoogle').hidden=!visit;
    el('footInfo').textContent=visit ? (idx+1)+'. '+historyText(visit)+(chosen?'':' · '+t('footMissing')) : t('footEmpty');
    if (visit) {
      const loc=coordinates(visit);
      el('footGoogle').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(chosen?loc.lat+','+loc.lon:visit.name+' 高雄');
    }
    if (!valid.length) return;
    const w=640,h=460;
    let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;
    for (const p of valid) { xmin=Math.min(xmin,p.x); xmax=Math.max(xmax,p.x); ymin=Math.min(ymin,p.y); ymax=Math.max(ymax,p.y); }
    const close=focusVisit && chosen;
    const fit=Math.min((w-90)/Math.max(1e-10,xmax-xmin),(h-90)/Math.max(1e-10,ymax-ymin));
    const zoom=close?16:Math.max(0,Math.min(15,Math.floor(Math.log2(fit/256))));
    const scale=256*2**zoom;
    const left=(close?chosen.x:(xmin+xmax)/2)*scale-w/2;
    const top=(close?chosen.y:(ymin+ymax)/2)*scale-h/2;
    if (streetTiles) {
      const side=2**zoom;
      for (let x=Math.max(0,Math.floor(left/256));x<=Math.min(side-1,Math.floor((left+w)/256));x++) {
        for (let y=Math.max(0,Math.floor(top/256));y<=Math.min(side-1,Math.floor((top+h)/256));y++) {
          svg.append(svgNode('image',{x:x*256-left,y:y*256-top,width:256,height:256,href:'https://tile.openstreetmap.org/'+zoom+'/'+x+'/'+y+'.png'}));
        }
      }
    }
    let line='',start=true;
    for (const p of points) {
      if (!p) { start=true; continue; }
      line+=(start?'M':'L')+(p.x*scale-left).toFixed(2)+' '+(p.y*scale-top).toFixed(2)+' '; start=false;
    }
    svg.append(svgNode('path',{d:line,fill:'none',stroke:'#00534a','stroke-width':4,'stroke-opacity':.8}));
    function marker(p,n,active) {
      const x=p.x*scale-left,y=p.y*scale-top;
      const group=svgNode('g',{transform:'translate('+x+' '+y+')',cursor:'pointer'});
      const number=svgNode('text',{'text-anchor':'middle',y:5,fill:'white','font-size':14,'font-weight':'bold'});
      number.textContent=n+1;
      group.append(svgNode('circle',{r:active?17:14,fill:active?'#a83e20':'#23594f',stroke:'white','stroke-width':2}),number);
      group.onclick=()=>{footSelect.selectedIndex=n;drawFootprints();};
      svg.append(group);
    }
    points.forEach((p,n)=>{ if(p && n!==idx) marker(p,n,false); });
    if(chosen) marker(chosen,idx,true);
  }
  document.querySelectorAll('[data-footprint]').forEach(button=>button.onclick=()=>{
    focusVisit=false; renderedKey=null; footDialog.showModal(); updateFootprints();
  });
  footSelect.onchange=drawFootprints;
  el('footFit').onclick=()=>{focusVisit=false;drawFootprints();};
  el('footFocus').onclick=()=>{focusVisit=true;drawFootprints();};
  el('footTiles').onclick=()=>{
    streetTiles=!streetTiles;
    try { localStorage.setItem('chancecraft-street-map',streetTiles?'yes':'no'); } catch {}
    drawFootprints();
  };

  const card=el('cardDialog'), canvas=el('cardCanvas'), photoChoice=el('cardPhoto');
  let cardBlob=null, cardVersion=0;
  function paintFootprint(photo) {
    const ctx=canvas.getContext('2d'), selected=footSelect.selectedIndex, row=visits[selected];
    const points=visits.map(mapPoint);
    const box={x:44,y:175,w:992,h:photo?610:930};
    ctx.fillStyle='#f7f4ea'; ctx.fillRect(0,0,1080,1350);
    function label(text,x,y,font,color,max=990) {
      ctx.fillStyle=color; ctx.font=font; ctx.fillText(text,x,y,max);
    }
    label('CHANCECRAFT   /   KAOHSIUNG',44,54,'26px monospace','#466459');
    label(t('footprint'),44,138,'bold 72px Georgia,serif','#203a32');
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const p of points) if(p) {minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
    const scale=Math.min(9500000,(box.w-108)/Math.max(1e-9,maxX-minX),(box.h-108)/Math.max(1e-9,maxY-minY));
    const X=p=>box.x+box.w/2+(p.x-(minX+maxX)/2)*scale;
    const Y=p=>box.y+box.h/2+(p.y-(minY+maxY)/2)*scale;
    ctx.save();ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();
    ctx.fillStyle='#e9ece2';ctx.fillRect(box.x,box.y,box.w,box.h);
    ctx.fillStyle='#aab9a9';
    for(const site of dataset?.stations || []) {
      const p=mapPoint(site);if(!p)continue;
      const x=X(p),y=Y(p);
      if(x>=box.x && x<=box.x+box.w && y>=box.y && y<=box.y+box.h) ctx.fillRect(x,y,2.4,2.4);
    }
    let move=true;ctx.beginPath();
    for(const p of points){if(!p){move=true;continue;} if(move)ctx.moveTo(X(p),Y(p));else ctx.lineTo(X(p),Y(p));move=false;}
    ctx.strokeStyle='#336b59';ctx.lineWidth=4;ctx.stroke();
    const numbered=new Set([points.findIndex(Boolean),points.findLastIndex(Boolean),selected]);
    function pin(p,n,large) {
      const x=X(p),y=Y(p);ctx.beginPath();ctx.arc(x,y,large?21:6,0,2*Math.PI);
      ctx.fillStyle=n===selected?'#a73922':'#295847';ctx.fill();ctx.strokeStyle='#fffdf7';ctx.lineWidth=large?3:1;ctx.stroke();
      if(large){ctx.textAlign='center';label(String(n+1),x,y+7,'bold 22px sans-serif','white',37);ctx.textAlign='left';}
    }
    points.forEach((p,n)=>{if(p)pin(p,n,false);});
    for(const n of numbered) if(n!==selected && points[n]) pin(points[n],n,true);
    if(points[selected]) pin(points[selected],selected,true);
    ctx.restore();
    if(photo){
      const area={x:44,y:805,w:992,h:300};
      ctx.fillStyle='#e4ded2';ctx.fillRect(area.x,area.y,area.w,area.h);
      const ratio=Math.min(area.w/photo.naturalWidth,area.h/photo.naturalHeight);
      const w=photo.naturalWidth*ratio,h=photo.naturalHeight*ratio;
      ctx.drawImage(photo,area.x+(area.w-w)/2,area.y+(area.h-h)/2,w,h);
    }
    label(t('cardLegend'),44,1145,'23px sans-serif','#46594c');
    label('#'+(selected+1)+'  '+displayName(resolveVisit(row)),44,1215,'bold 52px Georgia,serif','#203a32');
    label(historyText(row),44,1260,'27px sans-serif','#354339');
    label('chancecraft.github.io',44,1320,'24px monospace','#466459');
  }
  async function prepareCard() {
    const version=++cardVersion;
    cardBlob=null;el('cardSave').disabled=true;el('cardShare').disabled=true;el('cardStatus').textContent='';
    const row=visits[footSelect.selectedIndex];if(!row)return;
    let img=null,url;
    try {
      if(photoChoice.value!=='') {
        const photo=row.photos.find(p=>p.id===photoChoice.value);
        url=URL.createObjectURL(photo.blob);img=new Image();img.src=url;await img.decode();
      }
      if(version!==cardVersion)return;
      paintFootprint(img);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(version!==cardVersion)return;
      if(!blob)throw Error('PNG');
      cardBlob=blob;el('cardSave').disabled=false;el('cardShare').disabled=false;
    } catch { if(version===cardVersion)el('cardStatus').textContent=t('cardError'); }
    finally { if(url)URL.revokeObjectURL(url); }
  }
  function resetCard() {
    el('cardPlatforms').hidden=true;
    const row=visits[footSelect.selectedIndex];if(!row){card.close();return;}
    photoChoice.replaceChildren(new Option(t('cardNone'),''));
    (row.photos || []).forEach((p,i)=>photoChoice.add(new Option(t('photos')+' '+(i+1),p.id)));
    prepareCard();
  }
  el('footCard').onclick=()=>{card.showModal();resetCard();};
  photoChoice.onchange=prepareCard;
  card.onclose=()=>{++cardVersion;cardBlob=null;};
  el('cardSave').onclick=()=>{if(cardBlob)download(cardBlob,'chancecraft-footprints.png');};
  function cardCaption() {
    return [t('footprint'),historyText(visits[footSelect.selectedIndex]),'IG @chancecraft.studio',
      '#偶然製造 #迷路在高雄 #CHANCECRAFT #LostInMyHometown','https://chancecraft.github.io/'].join('\n');
  }
  el('cardCopy').onclick=async()=>{
    try {await navigator.clipboard.writeText(cardCaption());el('cardStatus').textContent=t('copied');}
    catch {prompt(t('copyCaption'),cardCaption());}
  };
  el('cardShare').onclick=()=>{
    const text=encodeURIComponent(cardCaption());
    el('cardX').href='https://x.com/intent/tweet?text='+text;
    el('cardThreads').href='https://www.threads.com/intent/post?text='+text;
    el('cardPlatforms').hidden=false;el('cardPlatforms').querySelector('a').focus();
  };
  el('cardNative').onclick=async()=>{
    if(!cardBlob)return;
    const blob=cardBlob;
    try {
      const file=new File([blob],'chancecraft-footprints.png',{type:'image/png'});
      if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text:cardCaption()});return;}
    } catch(error){if(error.name==='AbortError')return;}
    download(blob,'chancecraft-footprints.png');el('cardStatus').textContent=t('cardFallback');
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
