(()=>{"use strict";
const words=[
  [
    "偶然製造所",
    "選擇照片",
    "重新抽取模板",
    "下載作品",
    "分享作品",
    "複製文案",
    "照片僅在本機處理",
    "刻意出發，偶然遇見。",
    "無法讀取照片"
  ],
  [
    "CHANCECRAFT STUDIO",
    "Choose photo",
    "Shuffle template",
    "Download",
    "Share",
    "Copy caption",
    "Photos stay on your device",
    "Set out with intention. Discover by chance.",
    "Cannot read photo"
  ],
  [
    "偶然製造スタジオ",
    "写真を選ぶ",
    "テンプレートを変更",
    "保存",
    "共有",
    "文章をコピー",
    "写真は端末内で処理します",
    "出かけよう、偶然に出会うために。",
    "写真を読み込めません"
  ],
  [
    "CHANCECRAFT 스튜디오",
    "사진 선택",
    "템플릿 변경",
    "다운로드",
    "공유",
    "문구 복사",
    "사진은 기기에서만 처리됩니다",
    "떠나고, 우연히 만나다.",
    "사진을 읽을 수 없습니다"
  ]
];
const extra = [
  ['站點／日期（選填）','填入抽中的站名','尺寸','格式','已複製文案','已下載作品，可貼上分享文案。','無法匯出照片'],
  ['Stop / date (optional)','Use drawn stop','Size','Format','Caption copied','Image downloaded. Paste the caption to share.','Could not export image'],
  ['駅名・日付（任意）','抽選した駅名を入力','サイズ','形式','文章をコピーしました','画像を保存しました。文章を貼り付けて共有できます。','画像を書き出せません'],
  ['정류장 / 날짜 (선택)','뽑은 정류장 입력','크기','형식','문구를 복사했습니다','이미지를 저장했습니다. 문구를 붙여 넣어 공유하세요.','사진을 내보낼 수 없습니다']
];
const langs = ['zh-Hant','en','ja','ko'];
const section = document.createElement('section');
section.id = 'studio';
section.innerHTML = `
  <h2></h2><p id="studioPrivacy"></p>
  <label id="studioChoose" for="studioFile"></label>
  <input id="studioFile" type="file" accept="image/*" style="display:block;max-width:100%">
  <p><label id="studioNoteLabel" for="studioNote"></label>
    <input type="text" id="studioNote" maxlength="60" style="display:block;width:100%;font:inherit">
    <button id="useStop" class="secondary"></button></p>
  <p><label><span id="ratioLabel"></span> <select id="studioRatio"><option value="1350">4:5</option><option value="1920">9:16</option><option value="1080">1:1</option></select></label>
  <label><span id="formatLabel"></span> <select id="studioFormat"><option>JPEG</option><option>PNG</option></select></label></p>
  <canvas id="studioCanvas" width="1080" height="1350" style="width:100%;height:auto" hidden></canvas>
  <p id="studioStatus" role="status"></p><button id="studioShuffle"></button><button id="studioDownload"></button>
  <button id="studioShare" aria-controls="socialPanel" aria-expanded="false"></button>
  <div id="socialPanel" hidden>
    <nav class="social-platforms">
      <a id="sendIG" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram</a>
      <a id="sendX" target="_blank" rel="noopener noreferrer">X</a>
      <a id="sendThreads" target="_blank" rel="noopener noreferrer">Threads</a>
      <a id="sendFB" href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">Facebook</a>
    </nav>
    <p id="socialHint"></p><label id="captionLabel" for="captionPreview"></label>
    <textarea id="captionPreview" readonly></textarea><button id="studioCopy" class="secondary"></button>
    <button id="systemShare" class="secondary"></button>
  </div>`;
document.querySelector('main').insertBefore(section,document.querySelector('.about'));
const q = id => document.getElementById(id);
const canvas = q('studioCanvas'), ctx = canvas.getContext('2d');
const logo = new Image();
let photo, style = 0, lang = 0, sequence = 0;
let useSelectedName = false;
const palette = [
  ['#f04727','#171511'], ['#161324','#dcff4d'], ['#f0eadf','#193a6c'],
  ['#e8e3d7','#342e26'], ['#2934a6','#ffd0b5'], ['#faf9f6','#242321'],
  ['#f6f2e9','#484337'], ['#ced8ce','#2c4640'], ['#e7dfcf','#493b30'],
  ['#334b58','#ece5d5'], ['#f7f4ed','#4e413a'], ['#d9c4b7','#553e37'],
  ['#edeee9','#44545a'], ['#f3ecdb','#34463e']
];
function type(text, x, y, font, limit) {
  ctx.font = font;
  ctx.fillText(text, x, y, limit);
}
function imageBox(x, y, w, h) {
  const scale = Math.min(w/photo.naturalWidth, h/photo.naturalHeight);
  const width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
  ctx.drawImage(photo, x + (w-width)/2, y + (h-height)/2, width, height);
}
function render() {
  updateCaption();
  if (!photo) return;
  const w = 1080, h = Number(q('studioRatio').value), t = words[lang], note = q('studioNote').value.trim();
  const [bg, ink] = palette[style];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  canvas.hidden = false;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h); ctx.fillStyle = ctx.strokeStyle = ink; ctx.lineWidth = 2;
  const location = note || strings.title[lang];
  const bold = size => '900 ' + size + 'px system-ui,sans-serif';
  const serif = size => 'italic ' + size + 'px Georgia,serif';
  const mono = size => size + 'px monospace';
  if (style === 0) {
    type('CHANCE', 36, 147, bold(170), 1008);
    type('CRAFT', 36, 289, bold(170), 1008);
    imageBox(36, 318, 1008, h-497);
    type(location, 36, h-89, bold(58), 1008);
  } else if (style === 1) {
    imageBox(0, 0, w, h-128);
    ctx.fillStyle = '#161324';
    ctx.fillRect(0, h-243, w, 243);
    ctx.fillStyle = ink;
    type(location, 38, h-120, serif(106), 1004);
  } else if (style === 2) {
    ctx.fillStyle = ink;
    ctx.fillRect(0,0,178,h);
    ctx.save(); ctx.translate(132,h-42); ctx.rotate(-Math.PI/2);
    ctx.fillStyle = bg; type('CHANCECRAFT',0,0,bold(153),h-90); ctx.restore();
    imageBox(200,40,850,h-214);
    ctx.fillStyle = ink;
    type(location,210,h-97,serif(63),825);
  } else if (style === 3) {
    type(location,42,124,serif(111),920);
    ctx.fillRect(44,150,992,2);
    const top = 182, ph = h-418;
    ctx.save(); ctx.translate(540,top+ph/2); ctx.rotate(-0.032);
    ctx.shadowColor='#342e2640'; ctx.shadowBlur=18;
    ctx.fillStyle='#fffefa'; ctx.fillRect(-475,-ph/2,950,ph);
    ctx.shadowBlur=0; imageBox(-453,-ph/2+22,906,ph-44); ctx.restore();
    type(t[7],52,h-110,serif(32),976);
  } else if (style === 4) {
    ctx.fillStyle=ink; ctx.fillRect(w*.59,0,w*.41,h);
    ctx.fillStyle='#fff1df'; type('CHANCE',36,162,bold(186),1008);
    imageBox(32,200,1016,h-405);
    ctx.fillStyle='#17152b'; ctx.fillRect(32,h-175,1016,94);
    ctx.fillStyle='#fff1df'; type(location,52,h-110,bold(50),966);
  } else if (style === 5) {
    type('CHANCECRAFT',48,87,'57px Georgia,serif',985);
    ctx.fillRect(48,110,984,2);
    imageBox(88,158,904,h-430);
    type(location,48,h-152,'68px Georgia,serif',984);
    type(t[7],50,h-94,serif(30),976);
  } else if (style === 6) {
    // A small photographic print floated high on warm uncoated stock.
    imageBox(112,84,856,h-410);
    ctx.textAlign='center';
    type(note,540,h-188,'40px Georgia,serif',878);
    ctx.fillRect(510,h-132,60,2);
    ctx.textAlign='left';
  } else if (style === 7) {
    // Sage book cloth with an ivory tipped-in plate and a narrow binding.
    ctx.fillStyle='#a7b5a7'; ctx.fillRect(36,0,5,h);
    ctx.fillStyle='#faf8ef'; ctx.fillRect(94,74,912,h-278);
    imageBox(115,95,870,h-320);
    ctx.fillStyle=ink; type(note,100,h-125,serif(38),898);
  } else if (style === 8) {
    // Photo corners hold the print above a ruled space for a handwritten note.
    const x=82,y=100,pw=916,ph=h-430;
    ctx.fillStyle='#faf6ed'; ctx.fillRect(x,y,pw,ph);
    imageBox(x+16,y+16,pw-32,ph-32);
    ctx.fillStyle='#8a7865';
    for (const [cx,cy,sx,sy] of [[x,y,1,1],[x+pw,y,-1,1],[x,y+ph,1,-1],[x+pw,y+ph,-1,-1]]) {
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+sx*34,cy);ctx.lineTo(cx,cy+sy*34);ctx.fill();
    }
    ctx.fillStyle='#bdae99';ctx.fillRect(x,h-172,pw,2);
    ctx.fillStyle=ink;type(note,x,h-187,serif(42),pw);
  } else if (style === 9) {
    // Blue-grey exhibition mount with fine brass rules.
    ctx.strokeStyle='#ae9c77';ctx.strokeRect(45,48,990,h-165);
    imageBox(82,88,916,h-348);
    ctx.fillStyle=ink;type(note,85,h-164,'36px Georgia,serif',905);
  } else if (style === 10) {
    // A book spread: the photograph crosses the gutter but the caption sits outside it.
    const gutter=198;
    ctx.fillStyle='#e6e0d6';ctx.fillRect(gutter,36,3,h-132);
    imageBox(230,78,795,h-236);
    ctx.save();ctx.translate(143,h-160);ctx.rotate(-Math.PI/2);
    ctx.fillStyle=ink;type(note,0,0,'38px Georgia,serif',h-270);ctx.restore();
  } else if (style === 11) {
    // A wide white instant-print margin, finished with two translucent tape tabs.
    const ph=h-272;
    ctx.fillStyle='#fffdf7';ctx.fillRect(90,80,900,ph);
    imageBox(119,110,842,ph-158);
    ctx.fillStyle='#c2ac838c';ctx.fillRect(134,64,150,35);ctx.fillRect(803,64,134,35);
    ctx.fillStyle=ink;type(note,126,h-240,serif(39),825);
  } else if (style === 12) {
    // An inset caption rail keeps a horizontal landscape visually open.
    ctx.fillStyle='#dae0db';ctx.fillRect(0,h*.69,w,h*.31);
    imageBox(54,72,972,h*.73);
    ctx.fillStyle=ink;ctx.fillRect(58,h-180,4,52);
    type(note,84,h-141,'38px Georgia,serif',928);
  } else {
    // A deckled lower edge turns the image mount into a loose journal leaf.
    const edge=h-246;
    ctx.fillStyle='#e1e7dc';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,0);
    for(let x=w;x>=0;x-=12)ctx.lineTo(x,edge+3*Math.sin(x*.086)+2*Math.cos(x*.043));
    ctx.lineTo(0,0);ctx.fill();
    imageBox(66,66,948,edge-120);
    ctx.fillStyle=ink;type(note,68,h-138,'42px Georgia,serif',940);
  }
  ctx.fillStyle = style === 2 ? '#193a6c' : ink;
  type('chancecraft.github.io',style === 2 ? 210 : 48,h-30,mono(22),670);
  if (logo.complete && logo.naturalWidth) {
    const scale = Math.min(148/logo.naturalWidth,55/logo.naturalHeight);
    const lw = logo.naturalWidth*scale, lh = logo.naturalHeight*scale;
    ctx.drawImage(logo,w-58-lw,h-16-lh,lw,lh);
  }

}
logo.onload = render; logo.src = 'brand.jpg';
function translate() {
  lang = Math.max(0,langs.indexOf(document.documentElement.lang));
  const t = words[lang], e = extra[lang];
  section.querySelector('h2').textContent = t[0];
  ['studioChoose','studioShuffle','studioDownload','studioShare','studioCopy','studioPrivacy']
    .forEach((id,i) => { q(id).textContent = t[i+1]; });
  ['studioNoteLabel','useStop','ratioLabel','formatLabel'].forEach((id,i) => { q(id).textContent = e[i]; });
  if (useSelectedName) q('studioNote').value = window.chancecraftSelection();
  if (!photo) q('studioStatus').textContent = '';
  for (const id of ['systemShare','socialHint','captionLabel']) q(id).textContent = strings[id][lang];
  render();
}
function updateControls() {
  for (const id of ['studioShuffle','studioDownload','systemShare']) q(id).disabled = !photo;
  q('useStop').disabled = !window.chancecraftSelection();
}
new MutationObserver(() => { translate(); updateControls(); }).observe(document.documentElement,
  {attributes:true,attributeFilter:['lang']});
new MutationObserver(updateControls).observe(q('station'),{childList:true});
translate(); updateControls();
let remainingStyles=[];
function nextStyle() {
  if (!remainingStyles.length) {
    remainingStyles=palette.map((_,index)=>index);
    // At a cycle boundary, keep the previous frame out of the first draw.
    if (remainingStyles.length>1 && style>=0) {
      remainingStyles.splice(style,1); remainingStyles.push(style);
      return remainingStyles.splice(Math.floor(Math.random()*(remainingStyles.length-1)),1)[0];
    }
  }
  return remainingStyles.splice(Math.floor(Math.random()*remainingStyles.length),1)[0];
}
q('studioFile').onchange = async () => {
  const file = q('studioFile').files[0], seq = ++sequence;
  if (!file) return;
  const url = URL.createObjectURL(file);
  photo = null; canvas.hidden = true; q('studioStatus').textContent = ''; updateControls();
  try {
    const im = new Image(); im.src = url; await im.decode();
    if (seq !== sequence) return;
    photo = im; remainingStyles=[]; style=-1; style=nextStyle(); render();
  } catch { if (seq === sequence) q('studioStatus').textContent = words[lang][8]; }
  finally { URL.revokeObjectURL(url); updateControls(); }
};
q('useStop').onclick = () => {
  q('studioNote').value = window.chancecraftSelection(); useSelectedName = true; render();
};
q('studioNote').oninput = () => { useSelectedName = false; render(); };
q('studioRatio').onchange = render;
q('studioShuffle').onclick = () => { style = nextStyle(); q('studioStatus').textContent=''; render(); };
function caption() {
  return [strings.join[lang], q('studioNote').value.trim(), 'IG @chancecraft.studio',
    '#偶然製造 #迷路在高雄 #CHANCECRAFT #LostInMyHometown','https://chancecraft.github.io/']
    .filter(Boolean).join('\n');
}
function updateCaption() {
  const text = caption();
  q('captionPreview').value = text;
  q('sendX').href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
  q('sendThreads').href = 'https://www.threads.com/intent/post?text=' + encodeURIComponent(text);
}
function blob() {
  const type = q('studioFormat').value === 'PNG' ? 'image/png' : 'image/jpeg';
  return new Promise((resolve,reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error(extra[lang][6])),type,.92));
}
function download(b) {
  const url = URL.createObjectURL(b), a = document.createElement('a');
  a.href = url; a.download = 'chancecraft.' + (b.type === 'image/png' ? 'png' : 'jpg'); a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function copyCaption() {
  try { await navigator.clipboard.writeText(caption()); q('studioStatus').textContent = extra[lang][4]; }
  catch { prompt(words[lang][5],caption()); }
}
q('studioCopy').onclick = copyCaption;
q('studioDownload').onclick = async () => {
  try { download(await blob()); } catch { q('studioStatus').textContent = extra[lang][6]; }
};
function openSocial() {
  q('socialPanel').hidden = false;
  q('studioShare').setAttribute('aria-expanded','true');
  updateCaption();
  q('sendIG').focus();
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(caption()).then(() => {
    q('studioStatus').textContent = extra[lang][4];
  }).catch(() => { /* Caption remains visible for manual copying. */ });
}
q('studioShare').onclick = openSocial;
q('systemShare').onclick = async () => {
  let b;
  try {
    b = await blob();
    const f = new File([b], 'chancecraft.' + (b.type === 'image/png' ? 'png' : 'jpg'), {type:b.type});
    if (navigator.canShare?.({files:[f]})) { await navigator.share({files:[f],text:caption()}); return; }
  } catch (e) {
    if (e.name === 'AbortError') return;
    if (!b) { q('studioStatus').textContent = extra[lang][6]; return; }
  }
  download(b); await copyCaption(); q('studioStatus').textContent = extra[lang][5];
};
})();
