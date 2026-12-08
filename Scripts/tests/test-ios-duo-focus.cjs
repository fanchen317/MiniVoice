const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const out=path.resolve('.build/reports/ui/duo-focus');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.resolve('.build/work/duo-focus-')));
app.whenReady().then(async()=>{let win;try{
 win=new BrowserWindow({show:false,width:669,height:951,useContentSize:true,webPreferences:{backgroundThrottling:false}});const js=s=>win.webContents.executeJavaScript(s,true);
 await win.loadURL((process.env.MINIVOICE_WALL_TEST_URL||'http://127.0.0.1:5310')+'/tests/wall-mobile.html?host=ios');await pause(1200);
 await js("window.miniVoiceOcclusions=[{x:525,y:0,width:144,height:160}];window.miniVoiceFold={duo:true,top:0,bottom:0};dispatchEvent(new Event('minivoice-insets'));document.querySelector('.mv-wall-card').click()");await pause(1100);
 const read=`(()=>{const f=document.querySelector('.mv-wall-focused').getBoundingClientRect();return {x:f.x+f.width/2,top:f.top,width:f.width,target:innerWidth/2}})()`;
 const portrait=await js(read);assert.ok(Math.abs(portrait.x-portrait.target)<1&&portrait.top>160,JSON.stringify(portrait));
 fs.writeFileSync(path.join(out,'portrait.png'),(await win.webContents.capturePage()).toPNG());
 win.setContentSize(1100,800);await js("window.miniVoiceOcclusions=[];dispatchEvent(new Event('minivoice-insets'))");await pause(1000);
 const results=[];
 for(const book of [true,false]){
  await js(`window.focusFrames=[];window.miniVoiceFold={duo:true,top:0,bottom:0,left:${book?535:0},right:${book?565:0}};dispatchEvent(new Event('minivoice-insets'));{const start=performance.now();const tick=()=>{const r=document.querySelector('.mv-wall-focused').getBoundingClientRect();focusFrames.push({t:performance.now()-start,x:r.x+r.width/2,width:r.width});if(performance.now()-start<800)requestAnimationFrame(tick)};requestAnimationFrame(tick)};true`);
  await pause(900);const frames=await js('focusFrames'),target=book?(20+535)/2:550;
  assert.ok(Math.abs(frames.at(-1).x-target)<1,JSON.stringify(frames.at(-1)));
  const first=frames[0].x;assert.ok(frames.some(f=>Math.abs(f.x-first)>3&&Math.abs(f.x-target)>3),'has actual intermediate focus positions');
  results.push({book,target,frames});
 }
 const outerLandscape=[678,466,{},[{x:0,y:0,width:84,height:82}],{left:84,bottom:34}];
 const setPose=async ([width,height,fold,occlusions,safe])=>{
  win.setContentSize(width,height);
  await js(`(()=>{window.miniVoiceFold=${JSON.stringify({duo:true,top:0,bottom:0,left:0,right:0,...fold})};
   window.miniVoiceOcclusions=${JSON.stringify(occlusions)};
   for(const [side,value] of Object.entries(${JSON.stringify({top:0,bottom:0,left:0,right:0,...safe})}))document.documentElement.style.setProperty('--mv-safe-'+side,value+'px');
   dispatchEvent(new Event('minivoice-insets'));
  })()`);
  await pause(850);
 };
 const compactWidths=[];
 for(const pose of [
  [466,678,{},[{x:382,y:0,width:84,height:174}],{right:84,bottom:34}],
  [669,951,{top:455.5,bottom:495.5},[{x:525,y:0,width:144,height:82}],{top:82,bottom:34}],
  outerLandscape,
 ]){
  await setPose(pose);
  const focus=await js(read);
  assert.ok(Math.abs(focus.x-focus.target)<=1,JSON.stringify(focus));
  compactWidths.push(focus.width);
 }
 assert.ok(Math.max(...compactWidths)-Math.min(...compactWidths)<=1,`100% card widths differ: ${compactWidths}`);
 const readBottom=`(()=>{const box=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
  return {height:innerHeight,dock:box('.mv-wall-dock'),settings:box('[data-wall-control=settings]'),compact:document.querySelector('.mv-wall-dock').classList.contains('is-compact')};
 })()`;
 for(const x of [0,594]){
  const occlusion={x,y:386,width:84,height:80};
  await setPose([678,466,{},[occlusion],{[x===0?'left':'right']:84,bottom:34}]);
  await pause(3600);
  const compact=await js(readBottom);
  assert.equal(compact.compact,true);
  await js("document.querySelector('.wp-dock-meter').click()");
  await pause(800);
  const expanded=await js(readBottom);
  assert.equal(expanded.compact,false);
  for(const state of [compact,expanded])for(const rect of [state.dock,state.settings]){
   assert.ok(Math.abs(state.height-rect.bottom-14)<=1,JSON.stringify(state));
   assert.ok(rect.right<=x||rect.left>=x+84,JSON.stringify(state));
  }
  assert.ok(expanded.dock.right+11<=expanded.settings.left,JSON.stringify(expanded));
 }
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({portrait,results,compactWidths},null,2));console.log('PASS Duo focus motion, equal compact focus widths, and bottom controls in both landscape rotations');win.destroy();app.exit(0);
}catch(e){console.error(e);win?.destroy();app.exit(1);}});
