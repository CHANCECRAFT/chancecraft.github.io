/* Local photo journal and portable ZIP backups. */
const journal = (() => {
  let db;
  function request(req) {
    return new Promise((resolve,reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function change(edit) {
    const tx = db.transaction('entries','readwrite');
    const finished = new Promise((resolve,reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error('Transaction aborted'));
    });
    edit(tx.objectStore('entries'));
    await finished;
  }
  // ArrayBuffers work in WebKit even where structured cloning a Blob into IndexedDB fails.
  async function pack(photos) {
    return Promise.all(photos.map(async ({id,blob})=>({id,bytes:await blob.arrayBuffer()})));
  }
  async function merge(entries) {
    entries=await Promise.all(entries.map(async row=>({...row,photos:await pack(row.photos || [])})));
    return change(store => {
      for (const row of entries) {
        const lookup = store.get(row.key);
        lookup.onsuccess = () => { const old=lookup.result;
          if (!old) store.put(row);
          else {
            const ids=new Set((old.photos || []).map(p=>p.id));
            const extra=(row.photos || []).filter(p=>!ids.has(p.id));
            if (extra.length) store.put({...old,photos:[...(old.photos || []),...extra]});
          } };
      }
    });
  }
  async function open(resolveLegacy) {
    const req = indexedDB.open('chancecraft-journal',1);
    req.onupgradeneeded = () => req.result.createObjectStore('entries',{keyPath:'key'});
    db = await request(req);
    let old;
    try { old = localStorage.getItem('lost-kh-v1'); } catch { return; }
    if (old) {
      const entries = JSON.parse(old);
      if (!Array.isArray(entries)) throw Error('Invalid history');
      const rows = entries.filter(v => v && typeof v.name === 'string' && typeof v.type === 'string').map((v,index) => {
        const station = resolveLegacy(v);
        return {lat:station.lat,lon:station.lon,id:station.id || v.type+':'+v.name,type:v.type,name:v.name,names:station.names || {},date:v.date || '',
          key:'legacy:'+JSON.stringify([v.id || '',v.type,v.name,v.date || '',index]),order:-index,photos:[]};
      });
      await merge(rows);
      if (localStorage.getItem('lost-kh-v1') === old) localStorage.removeItem('lost-kh-v1');
    }
  }
  async function read() {
    const rows = await request(db.transaction('entries').objectStore('entries').getAll());
    for (const row of rows) row.photos=(row.photos || []).map(p=>({id:p.id,blob:p.blob || new Blob([p.bytes],{type:'image/jpeg'})}));
    return rows.sort((a,b) => a.date.localeCompare(b.date) || a.order-b.order || a.key.localeCompare(b.key));
  }
  async function photograph(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const scale = Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height = Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      return await new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Photo')), 'image/jpeg',.9));
    } finally { URL.revokeObjectURL(url); }
  }
  async function archive(rows,describe,kml) {
    const entries=[], parts=[];
    let error;
    const zip=new fflate.Zip((err,bytes)=>{ if (err) error=err; else parts.push(new Blob([bytes])); });
    function write(path,bytes) {
      const member=new fflate.ZipPassThrough(path);
      zip.add(member); member.push(bytes,true);
      if (error) throw error;
    }
    for (const [index,row] of rows.entries()) {
      const {photos=[],...entry}=row;
      entry.photos=[];
      for (const [n,p] of photos.entries()) {
        const name=row.name.replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,60);
        const file='photos/'+String(index+1).padStart(4,'0')+'-'+name+'-'+(n+1)+'.jpg';
        write(file,new Uint8Array(await p.blob.arrayBuffer()));
        entry.photos.push({id:p.id,file});
      }
      entries.push(entry);
    }
    write('footsteps.kml',fflate.strToU8(kml));
    write('journeys.txt',fflate.strToU8(rows.map((v,i)=>(i+1)+'. '+describe(v)).join('\n')));
    write('chancecraft.json',fflate.strToU8(JSON.stringify({format:'chancecraft-journal',version:1,entries})));
    zip.end();
    if (error) throw error;
    return new Blob(parts,{type:'application/zip'});
  }
  async function restore(file) {
    const files = fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{
      filter: f => f.compression === 0 && (f.name === 'chancecraft.json' || /^photos\/[^/]+\.jpg$/.test(f.name))
    });
    if (!files['chancecraft.json']) throw Error('Missing manifest');
    const manifest = JSON.parse(fflate.strFromU8(files['chancecraft.json']));
    if (manifest.format !== 'chancecraft-journal' || manifest.version !== 1 || !Array.isArray(manifest.entries)) throw Error('Invalid backup');
    const rows = [], keys = new Set();
    for (const e of manifest.entries) {
      if (!e || !['key','id','type','name','date'].every(k=>typeof e[k]==='string') || !e.key || !e.name ||
          !['台鐵','捷運','輕軌','公車'].includes(e.type) || !Number.isFinite(e.order) || keys.has(e.key)) throw Error('Invalid entry');
      keys.add(e.key);
      const names = {};
      for (const k of ['Zh_tw','En','Ja','Ko']) if (typeof e.names?.[k] === 'string') names[k]=e.names[k];
      const row = {key:e.key,id:e.id,type:e.type,name:e.name,date:e.date,order:e.order,names};
      if (Number.isFinite(e.lat) && Number.isFinite(e.lon) && Math.abs(e.lat)<=90 && Math.abs(e.lon)<=180) { row.lat=e.lat; row.lon=e.lon; }
      row.photos=[];
      if (!Array.isArray(e.photos) || (!e.photos.length && !e.key.startsWith('legacy:'))) throw Error('Missing photos');
      const ids=new Set();
      for (const p of e.photos) {
        if (!p || typeof p.id!=='string' || !p.id || ids.has(p.id) || typeof p.file!=='string' || !p.file.startsWith('photos/')) throw Error('Invalid photo');
        const bytes=files[p.file];
        if (!bytes || bytes[0]!==255 || bytes[1]!==216) throw Error('Invalid JPEG');
        const blob=new Blob([bytes],{type:'image/jpeg'}), url=URL.createObjectURL(blob);
        try { const img=new Image(); img.src=url; await img.decode(); } finally { URL.revokeObjectURL(url); }
        row.photos.push({id:p.id,blob}); ids.add(p.id); delete files[p.file];
      }
      rows.push(row);
    }
    await merge(rows);
  }
  return {open,read,photograph,archive,restore,
    add:async row=>{ const photos=await pack(row.photos); return change(store=>store.add({...row,photos})); },
    append:async(key,input)=>{ const pics=await pack(input); return change(store=>{
      const read=store.get(key);
      read.onsuccess=()=>{ const row=read.result; if (!row) {store.transaction.abort();return;} store.put({...row,photos:[...(row.photos || []),...pics]}); };
    }); },
    remove: keys => change(store => keys.forEach(key => store.delete(key)))
  };
})();