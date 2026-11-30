(()=>{"use strict";
const words=[
["偶然製造所","選擇照片","重新抽取模板","下載作品","分享作品","複製文案","照片僅在本機處理","刻意出發，偶然遇見。","留白攝影集","底片紀錄","城市明信片","城市雜誌","日常詩集","探索紀念票","無法讀取照片","請先選擇照片"],
["CHANCECRAFT STUDIO","Choose photo","Shuffle template","Download","Share","Copy caption","Photos stay on your device","Set out with intention. Discover by chance.","Gallery","Film frame","Postcard","Editorial","Poetry","Journey ticket","Cannot read photo","Choose a photo first"],
["偶然製造スタジオ","写真を選ぶ","テンプレートを変更","保存","共有","文章をコピー","写真は端末内で処理します","出かけよう、偶然に出会うために。","写真集","フィルム","絵葉書","雑誌","詩集","旅の記念券","写真を読み込めません","写真を選んでください"],
["CHANCECRAFT 스튜디오","사진 선택","템플릿 변경","다운로드","공유","문구 복사","사진은 기기에서만 처리됩니다","떠나고, 우연히 만나다.","사진집","필름","엽서","잡지","시집","여행 기념표","사진을 읽을 수 없습니다","사진을 선택하세요"]];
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
  <button id="studioShare" class="secondary"></button><button id="studioCopy" class="secondary"></button>`;
document.querySelector('main').insertBefore(section,document.querySelector('.about'));
const q = id => document.getElementById(id);
const canvas = q('studioCanvas'), ctx = canvas.getContext('2d');
const logo = new Image();
let photo, style = 0, lang = 0, sequence = 0;
let useSelectedName = false;
const palette = [['#f6f3ec','#2d302c'],['#242522','#eee8dc'],['#efe4d0','#594534'],
  ['#f8f7f1','#202722'],['#e7e8df','#354037'],['#eee9d9','#333933']];

function label(text, x, y, size, width, serif = false) {
  ctx.font = size + 'px ' + (serif ? 'Georgia, serif' : 'system-ui, sans-serif');
  ctx.fillText(text, x, y, width);
}
function rule(x, y, x2, y2, dash = []) {
  ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x2,y2); ctx.stroke(); ctx.setLineDash([]);
}
function imageBox(x, y, w, h) {
  const scale = Math.min(w/photo.naturalWidth, h/photo.naturalHeight);
  const width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
  ctx.drawImage(photo, x + (w-width)/2, y + (h-height)/2, width, height);
}
function render() {
  if (!photo) return;
  const w = 1080, h = Number(q('studioRatio').value), t = words[lang], note = q('studioNote').value.trim();
  const [bg, ink] = palette[style];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  canvas.hidden = false;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h); ctx.fillStyle = ctx.strokeStyle = ink; ctx.lineWidth = 2;
  const title = t[8+style], tagline = t[7];
  if (style === 0) {
    label(title,80,100,48,920,true); imageBox(110,150,860,h-425);
    rule(80,h-225,1000,h-225); label(tagline,80,h-158,36,920,true); label(note,80,h-108,26,920);
  } else if (style === 1) {
    for (let x=32; x<w-20; x+=66) {
      ctx.fillRect(x,42,32,24); ctx.fillRect(x,h-161,32,24);
    }
    imageBox(45,105,990,h-440); label(title,48,h-270,41,940);
    label([tagline,note].filter(Boolean).join('  /  '),48,h-207,26,990);
  } else if (style === 2) {
    imageBox(48,55,984,h-445); rule(50,h-350,1030,h-350);
    rule(580,h-310,580,h-98); label(title,62,h-266,43,490,true);
    label(tagline,62,h-205,28,485,true); label(note,620,h-212,26,388);
    for (const offset of [185,145]) rule(620,h-offset,1008,h-offset);
  } else if (style === 3) {
    label('CHANCECRAFT',48,125,104,980,true); rule(48,151,1032,151);
    label(title,52,208,32,975); imageBox(48,250,984,h-494);
    label(tagline,50,h-174,43,975,true); label(note,52,h-110,26,970);
  } else if (style === 4) {
    imageBox(72,68,820,h-436); ctx.save(); ctx.translate(997,86); ctx.rotate(Math.PI/2);
    label(title,0,0,38,h-420,true); ctx.restore();
    rule(76,h-300,170,h-300); label(tagline,75,h-223,44,920,true); label(note,78,h-154,29,918);
  } else {
    ctx.strokeRect(42,40,w-84,h-130);
    label(title,76,124,54,928,true); rule(42,172,w-42,172,[15,12]);
    imageBox(77,212,926,h-565); rule(42,h-313,w-42,h-313,[15,12]);
    label(tagline,75,h-232,39,910,true); label(note,75,h-162,28,910);
  }
  label('chancecraft.github.io',58,h-33,24,690);
  if (logo.complete && logo.naturalWidth) {
    const scale = Math.min(148/logo.naturalWidth,55/logo.naturalHeight);
    const lw = logo.naturalWidth*scale, lh = logo.naturalHeight*scale;
    ctx.drawImage(logo,w-58-lw,h-16-lh,lw,lh);
  }
  q('studioStatus').textContent = title;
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
  render();
}
function updateControls() {
  for (const id of ['studioShuffle','studioDownload','studioShare']) q(id).disabled = !photo;
  q('useStop').disabled = !window.chancecraftSelection();
}
new MutationObserver(() => { translate(); updateControls(); }).observe(document.documentElement,
  {attributes:true,attributeFilter:['lang']});
new MutationObserver(updateControls).observe(q('station'),{childList:true});
translate(); updateControls();
q('studioFile').onchange = async () => {
  const file = q('studioFile').files[0], seq = ++sequence;
  if (!file) return;
  const url = URL.createObjectURL(file);
  photo = null; canvas.hidden = true; q('studioStatus').textContent = ''; updateControls();
  try {
    const im = new Image(); im.src = url; await im.decode();
    if (seq !== sequence) return;
    photo = im; style = Math.floor(Math.random()*6); render();
  } catch { if (seq === sequence) q('studioStatus').textContent = words[lang][14]; }
  finally { URL.revokeObjectURL(url); updateControls(); }
};
q('useStop').onclick = () => {
  q('studioNote').value = window.chancecraftSelection(); useSelectedName = true; render();
};
q('studioNote').oninput = () => { useSelectedName = false; render(); };
q('studioRatio').onchange = render;
q('studioShuffle').onclick = () => { style = (style + 1 + Math.floor(Math.random()*5)) % 6; render(); };
function caption() {
  return [words[lang][7],q('studioNote').value.trim(),'#CHANCECRAFT #LostInMyHometown','https://chancecraft.github.io/']
    .filter(Boolean).join('\n');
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
q('studioShare').onclick = async () => {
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
