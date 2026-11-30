const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
(async()=>{
 const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
 let browser;
 try{
  browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/data/stations.json',r=>r.fulfill({json:{schemaVersion:1,stations:[{id:'捷運:fixture',type:'捷運',name:'測試站',lat:22.6,lon:120.3,evidence:'test fixture'}]}}));
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('#modes input').count(),8);
  await page.locator('#draw').click();
  assert.equal(await page.locator('#station').textContent(),'測試站');
  await page.locator('#visit').click();
  assert.equal(await page.locator('#draw').isDisabled(),true);
  for(const lang of ['en','ja','ko','zh-Hant']){
   await page.locator('#languagePicker').selectOption(lang);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
  }
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=32;c.height=24;return c.toDataURL().split(',')[1]});
  await page.locator('#studioFile').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.locator('#studioCanvas').waitFor({state:'visible'});
  for(const h of ['1080','1350','1920']){
   await page.locator('#studioRatio').selectOption(h);
   assert.equal(await page.locator('#studioCanvas').getAttribute('height'),h);
  }
  const dl=page.waitForEvent('download');await page.locator('#studioDownload').click();assert.match((await dl).suggestedFilename(),/\.jpg$/);
  assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
