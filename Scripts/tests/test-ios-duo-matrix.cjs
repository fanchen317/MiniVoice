const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pause=ms=>new Promise(r=>setTimeout(r,ms)),refs={},out=path.resolve('.build/reports/ui/duo-matrix');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.resolve('.build/work/duo-matrix-profile-')));
const poses=[
 ['outer-portrait',466,678,{},{top:0,bottom:34,left:0,right:84},[{x:399.67,y:29.33,width:37,height:37},{x:382,y:0,width:84,height:174}],true],
 ['outer-landscape',678,466,{},{top:0,bottom:34,left:84,right:0},[{x:29.33,y:29.33,width:37,height:37},{x:0,y:0,width:84,height:82}],true],
 ['table-portrait',669,951,{top:455.5,bottom:495.5},{top:82,bottom:34,left:0,right:0},[{x:525,y:0,width:144,height:82}],true],
 ['book-landscape',951,669,{left:455.5,right:495.5},{top:0,bottom:34,left:0,right:84},[{x:867,y:0,width:84,height:124}],true],
 ['open-portrait',669,951,{},{top:82,bottom:34,left:0,right:0},[{x:525,y:0,width:144,height:82}],true],
 ['open-landscape',951,669,{},{top:0,bottom:34,left:0,right:84},[{x:867,y:0,width:84,height:124}],true],
 ['bar-portrait',393,852,{},{top:59,bottom:34,left:0,right:0},[],false],
 ['bar-landscape',852,393,{},{top:0,bottom:21,left:59,right:59},[],false],
];
app.whenReady().then(async()=>{let win;const rows=[];try{
 win=new BrowserWindow({show:false,width:800,height:1100,useContentSize:true,webPreferences:{backgroundThrottling:false}});const js=s=>win.webContents.executeJavaScript(s,true);
 await win.loadURL((process.env.MINIVOICE_DUO_TEST_URL||'http://127.0.0.1:5311')+'/tests/wall-mobile.html?host=ios');for(let i=0;i<80;i++){if(await js("document.querySelector('main')?.dataset.ready==='true'"))break;await pause(100);}
 const click=async label=>{await js(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')===${JSON.stringify(label)}&&!e.closest('[hidden],[inert]'));if(!b)throw Error('missing '+${JSON.stringify(label)});b.click()})()`);await pause(200);};
 for(const [pose,w,h,fold,safe,occlusions,duo] of poses){win.setContentSize(w,h);await js(`(()=>{const s=document.documentElement.style;s.setProperty('--mv-safe-top','${safe.top}px');s.setProperty('--mv-safe-bottom','${safe.bottom}px');s.setProperty('--mv-safe-left','${safe.left}px');s.setProperty('--mv-safe-right','${safe.right}px');window.miniVoiceOcclusions=${JSON.stringify(occlusions)};window.miniVoiceFold=${JSON.stringify({duo,top:0,bottom:0,left:0,right:0,...fold})};dispatchEvent(new Event('minivoice-insets'));})()`);await pause(400);
  const isTwoColPlayer=w>h||Boolean(fold.top)||Boolean(fold.left);
  for(const [style,label] of [['simple','简易'],['library','音乐库'],['wall','音乐墙']])for(const [theme,labelTheme] of [['light','浅色模式'],['dark','深色模式']]){
   await click('打开侧边栏');await click('设置');await js(`(()=>{const b=[...document.querySelectorAll('.mv-style-picker button')].find(e=>e.textContent.trim()===${JSON.stringify(label)});b.click()})()`);await pause(300);
   await js(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===${JSON.stringify(labelTheme)});if(!b)throw Error('theme');b.click()})()`);await click('关闭弹窗');await pause(400);if(style==='library'){await js("document.querySelector('.mv-toolbar .mv-back')?.click()");await pause(350);}
   assert.equal(await js("document.querySelector('main').dataset.tableMode"),String(!!fold.top),'table posture applies to every style');
   const viewportCheck=await js("({scale:window.visualViewport?.scale??1,scrollW:document.documentElement.scrollWidth,wsScrollW:document.querySelector('main').scrollWidth,innerW:innerWidth})");
   assert.ok(Math.abs(viewportCheck.scale-1)<0.001&&viewportCheck.scrollW<=viewportCheck.innerW&&viewportCheck.wsScrollW<=viewportCheck.innerW,`${pose} ${style} unexpected global scale or overflow: ${JSON.stringify(viewportCheck)}`);
   const bounds=await js(`(()=>{const r=document.querySelector('.mv-scene').getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}})()`);assert.ok(bounds.top>=(fold.top?(fold.top+fold.bottom)/2:0)&&bounds.bottom<=h&&bounds.left>=0&&bounds.right<=w);
   if(style!=='wall'){
    const toolbarCheck=await js(`(()=>{const t=document.querySelector('.mv-toolbar').getBoundingClientRect(),targets=[...document.querySelectorAll('.mv-library,.mv-hero,.mv-lyrics')].filter(e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length).map(e=>e.getBoundingClientRect()),bodyTop=Math.min(...targets.map(r=>r.top)),occ=window.miniVoiceOcclusions||[];const btns=[...document.querySelectorAll('.mv-toolbar button')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());const maxBtnBottom=Math.max(...btns.map(r=>r.bottom));const hit=btns.some(r=>occ.some(o=>r.left<o.x+o.width&&r.right>o.x&&r.top<o.y+o.height&&r.bottom>o.y));return {toolbarBottom:t.bottom,maxBtnBottom,bodyTop,hit,firstLeft:btns[0]?.left,lastRight:btns.at(-1)?.right};})()`);
    assert.ok(toolbarCheck.maxBtnBottom<=toolbarCheck.bodyTop-6,`${pose} ${style} toolbar too close or overlaps content: ${JSON.stringify(toolbarCheck)}`);
    assert.ok(!toolbarCheck.hit,`${pose} ${style} toolbar button intersects system occlusion`);
    if(duo&&isTwoColPlayer){
     assert.ok(bounds.left<=22,`${pose} ${style} must not leave wide blank left strip: bounds.left=${bounds.left}`);
     assert.ok(h-bounds.bottom<=18,`${pose} ${style} must not leave wide blank bottom strip: bottomGap=${h-bounds.bottom}`);
    }
    if(pose==='open-landscape'||pose==='book-landscape'){
     assert.ok(w-bounds.right<=22,`${pose} ${style} must utilize full right width below top-right status cluster: rightGap=${w-bounds.right}`);
     if(style==='library'&&pose==='open-landscape'){
      const toolsRight=await js(`(()=>{const b=[...document.querySelectorAll('.mv-section-title button')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().right);return b.length?Math.max(...b):0;})()`);
      assert.ok(toolsRight<=867,`${pose} library section tools must stay clear of top-right status cluster: toolsRight=${toolsRight}`);
     }
    }
    if(pose==='outer-landscape'){
     assert.ok(w-bounds.right<=22,`${pose} ${style} outer-landscape right edge utilizes screen: rightGap=${w-bounds.right}`);
    }
    if(style==='simple'&&isTwoColPlayer){
     const cols=await js(`(()=>{const c=document.querySelector('.mv-cover').getBoundingClientRect(),d=document.querySelector('.mv-dock').getBoundingClientRect(),l=document.querySelector('.mv-lyrics').getBoundingClientRect(),exp=document.querySelector('.mv-lyrics>[aria-label="展开歌词"],.mv-lyrics>[aria-label="收起歌词"]');return {coverTop:c.top,dockBottom:d.bottom,lyrTop:l.top,lyrBottom:l.bottom,coverW:c.width,hasExpand:Boolean(exp)};})()`);
     assert.equal(cols.hasExpand,false,`${pose} landscape/split player must hide expand-lyrics button`);
     assert.ok(Math.abs(cols.coverTop-cols.lyrTop)<=2,`${pose} cover top must align flush with lyrics card top: ${cols.coverTop} vs ${cols.lyrTop}`);
     assert.ok(Math.abs(cols.dockBottom-cols.lyrBottom)<=2,`${pose} transport bottom must align flush with lyrics card bottom: ${cols.dockBottom} vs ${cols.lyrBottom}`);
    }
   }
   if(duo){
    const chromeBox=await js(`(()=>{const r=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom}};return {menu:r(document.querySelector('.mv-toolbar>[aria-label="打开侧边栏"]')),search:r(document.querySelector('.mv-toolbar .mv-search-control'))}})()`);
    refs[pose]=refs[pose]||{};
    if(style==='simple'&&theme==='light')refs[pose].chrome=chromeBox;
    if(style==='wall'){const c=refs[pose].chrome,near=(a,b,m)=>Math.abs(a-b)<=2;
     assert.ok(near(chromeBox.menu.left,c.menu.left)&&near(chromeBox.menu.top,c.menu.top)&&near(chromeBox.search.right,c.search.right)&&near(chromeBox.search.top,c.search.top),`${pose} wall menu/search must align with simple/library: ${JSON.stringify({wall:chromeBox,ref:c})}`);}
   }
   if(duo&&style==='wall'&&theme==='dark'){
    await js("document.querySelector('.mv-wall-card[data-wall-id=\"0\"]')?.click()");await pause(650);
    await js("if(document.querySelector('.mv-wall-dock')?.classList.contains('is-compact'))document.querySelector('.wp-dock-meter')?.click()");await pause(450);
    const wf=await js(`(()=>{const r=s=>{const b=document.querySelector(s)?.getBoundingClientRect();return b?{left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}:null;};const f=r('.mv-wall-focused'),m=r('.mv-toolbar>[aria-label="打开侧边栏"]'),s=r('.mv-toolbar .mv-search-control'),d=r('.mv-wall-dock'),st=r('[data-wall-control=settings]'),occ=window.miniVoiceOcclusions||[];const hit=f?occ.some(o=>f.left<o.x+o.width&&f.right>o.x&&f.top<o.y+o.height&&f.bottom>o.y):true;return {f,m,s,d,st,hit};})()`);
    assert.ok(wf.f&&!wf.hit,`${pose} wall focused card missing or hits occlusion: ${JSON.stringify(wf)}`);
    assert.ok(wf.f.top>=Math.max(wf.m.bottom,wf.s.bottom)+6,`${pose} wall focused card overlaps toolbar: ${JSON.stringify(wf)}`);
    assert.ok(wf.f.bottom<=wf.d.top-6,`${pose} wall focused card overlaps expanded dock: ${JSON.stringify(wf)}`);
    if(wf.st){
     const hitSt=wf.f.left<wf.st.right&&wf.f.right>wf.st.left&&wf.f.top<wf.st.bottom&&wf.f.bottom>wf.st.top;
     assert.equal(hitSt,false,`${pose} wall focused card overlaps settings button: ${JSON.stringify({f:wf.f,st:wf.st})}`);
     if(pose==='outer-portrait')assert.ok(Math.abs((w-wf.st.right)-16)<=2,`outer-portrait wall settings button must sink to bottom-right corner: rightGap=${w-wf.st.right}`);
     if(pose==='open-landscape'||pose==='book-landscape')assert.ok(Math.abs((w-wf.st.right)-20)<=2,`${pose} wall settings button must sink to bottom-right corner: rightGap=${w-wf.st.right}`);
    }
    const fCx=(wf.f.left+wf.f.right)/2,dCx=(wf.d.left+wf.d.right)/2;
    const expectedCx=pose==='book-landscape'?(20+455.5)/2:w/2;
    assert.ok(Math.abs(fCx-expectedCx)<=2,`${pose} wall focused card horizontal center mismatch: got=${fCx} expected=${expectedCx}`);
    assert.ok(Math.abs(dCx-fCx)<=2,`${pose} wall expanded dock center mismatch with focused card: dock=${dCx} card=${fCx}`);
    if(pose==='book-landscape')assert.ok(wf.f.right<=455.5+1,`${pose} wall focused card crosses fold: right=${wf.f.right}`);
    fs.writeFileSync(path.join(out,`wall-focus-${pose}.png`),(await win.webContents.capturePage()).toPNG());
   }
   if(theme==='dark'&&style==='simple'&&['open-landscape','table-portrait','book-landscape','outer-landscape'].includes(pose)){
    fs.writeFileSync(path.join(out,`${pose}-simple-dark-player.png`),(await win.webContents.capturePage()).toPNG());
   }
   if(theme==='light'&&style!=='wall')fs.writeFileSync(path.join(out,`${pose}-${style}-main.png`),(await win.webContents.capturePage()).toPNG());
   if(theme==='light'&&style==='library'&&(pose==='open-landscape'||pose==='bar-landscape')){
    await click('展开正在播放');await pause(250);
    const cols=await js(`(()=>{const c=document.querySelector('.mv-cover').getBoundingClientRect(),d=document.querySelector('.mv-dock').getBoundingClientRect(),l=document.querySelector('.mv-lyrics').getBoundingClientRect(),exp=document.querySelector('.mv-lyrics>[aria-label="展开歌词"]');return {coverTop:c.top,dockBottom:d.bottom,lyrTop:l.top,lyrBottom:l.bottom,hasExpand:Boolean(exp)};})()`);
    assert.equal(cols.hasExpand,false,`${pose} library landscape player hides expand button`);
    assert.ok(Math.abs(cols.coverTop-cols.lyrTop)<=2,`${pose} library cover top flush: ${JSON.stringify(cols)}`);
    assert.ok(Math.abs(cols.dockBottom-cols.lyrBottom)<=2,`${pose} library dock bottom flush: ${JSON.stringify(cols)}`);
    fs.writeFileSync(path.join(out,`${pose}-library-player.png`),(await win.webContents.capturePage()).toPNG());
    await js("document.querySelector('.mv-toolbar .mv-back')?.click()");await pause(250);
   }
   if(theme==='dark'&&style==='library'&&pose==='outer-portrait'){
    await click('展开正在播放');await pause(450);
    const lyr=await js(`(()=>{const box=document.querySelector('.mv-lyric-lines'),act=box?.querySelector('[data-active=true]');if(!box||!act)return null;const b=box.getBoundingClientRect(),a=act.getBoundingClientRect();return {boxH:b.height,boxCy:(b.top+b.bottom)/2,actCy:(a.top+a.bottom)/2,compact:box.dataset.compactLyrics,scrollTop:box.scrollTop};})()`);
    assert.ok(lyr&&Math.abs(lyr.actCy-lyr.boxCy)<=6,`outer-portrait library player must center active lyric line on entry: ${JSON.stringify(lyr)}`);
    fs.writeFileSync(path.join(out,'outer-portrait-library-dark-player.png'),(await win.webContents.capturePage()).toPNG());
    await js("document.querySelector('.mv-toolbar .mv-back')?.click()");await pause(250);
   }
   await click('打开侧边栏');await pause(400);const drawer=await js(`(()=>{const d=document.querySelector('.mv-drawer'),r=d.getBoundingClientRect(),s=d.parentElement.getBoundingClientRect(),cs=getComputedStyle(d.parentElement),sc=document.querySelector('.mv-scene').getBoundingClientRect();const availH=s.height-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);const subtitle=d.querySelector('header small')?.textContent?.trim();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,availH,shadeTop:s.top,shadeBottom:s.bottom,sceneLeft:sc.left,sceneRight:sc.right,subtitle}})()`);assert.ok(drawer.top>=(fold.top?(fold.top+fold.bottom)/2:0)&&drawer.bottom<=h,'drawer physical region');
   if(style!=='wall'){
    assert.equal(drawer.subtitle,'音乐让生活更美好',`${pose} ${style} sidebar tagline must be app motto`);
    assert.ok(Math.abs(drawer.height-drawer.availH)<=2,`${pose} ${style} drawer must be full height: ${drawer.height} vs ${drawer.availH}`);
    if(duo||w>h)assert.ok(Math.abs((drawer.top-drawer.shadeTop)-(drawer.shadeBottom-drawer.bottom))<=2,`${pose} ${style} drawer vertically centered: topGap=${drawer.top-drawer.shadeTop} bottomGap=${drawer.shadeBottom-drawer.bottom}`);
    assert.ok(drawer.width<=336.5,`${pose} ${style} drawer width <= 336: ${drawer.width}`);
    const closedCenter=(bounds.left+bounds.right)/2,recessedCenter=(drawer.sceneLeft+drawer.sceneRight)/2;
    assert.ok(Math.abs(recessedCenter-closedCenter)<=2&&drawer.sceneRight<=w-8,`${pose} ${style} recessed scene must stay centered in place without sideways shift or right clipping: ${JSON.stringify({bounds,drawer})}`);
   }
   if(duo){refs[pose]=refs[pose]||{};if(style==='simple'&&theme==='light')refs[pose].drawer=drawer;if(style==='wall'){const d=refs[pose].drawer;assert.ok(Math.abs(drawer.top-d.top)<=2&&Math.abs(drawer.bottom-d.bottom)<=2&&Math.abs(drawer.left-d.left)<=2,`${pose} wall sidebar height/position must match simple/library: ${JSON.stringify({wall:drawer,ref:d})}`);}}
   if (pose === 'table-portrait' && style !== 'wall' && theme === 'light') {
    await js("window.openCatalogDrawer = document.querySelector('.mv-drawer')");
    for (const [next,width,height,division,nextSafe,nextOcc] of [poses[3],poses[5],poses[2]]) {
     win.setContentSize(width,height);
     await js(`(()=>{const s=document.documentElement.style;s.setProperty('--mv-safe-top','${nextSafe.top}px');s.setProperty('--mv-safe-bottom','${nextSafe.bottom}px');s.setProperty('--mv-safe-left','${nextSafe.left}px');s.setProperty('--mv-safe-right','${nextSafe.right}px');window.miniVoiceOcclusions=${JSON.stringify(nextOcc)};window.miniVoiceFold=${JSON.stringify({duo:true,top:0,bottom:0,left:0,right:0,...division})};dispatchEvent(new Event('minivoice-insets'));})()`);
     await pause(450);
     const layout = await js(`(() => {
      const panel = document.querySelector('.mv-drawer');
      const box = panel.getBoundingClientRect();
      const close = panel.querySelector('[aria-label="关闭侧边栏"]'), target = close.getBoundingClientRect();
      return {same:panel===window.openCatalogDrawer,open:panel.parentElement.dataset.open,
       top:box.top,right:box.right,hit:close.contains(document.elementFromPoint(target.x+target.width/2,target.y+target.height/2))};
     })()`);
     assert.ok(layout.same && layout.open === 'true' && layout.hit, style+' retained drawer in '+next);
     assert.ok(layout.top >= (division.bottom || 0) && layout.right <= (division.left || width), style+' moved across '+next+' fold');
    }
   }
   if(theme==='light'&&style!=='wall')fs.writeFileSync(path.join(out,`${pose}-${style}-drawer.png`),(await win.webContents.capturePage()).toPNG());
   if(theme==='dark'&&style==='library'&&pose==='outer-landscape')fs.writeFileSync(path.join(out,'outer-landscape-library-dark-drawer.png'),(await win.webContents.capturePage()).toPNG());
   await click('设置');const modal=await js(`(()=>{const r=document.querySelector('.mv-modal').getBoundingClientRect(),s=document.querySelector('.mv-modal-shade'),cs=getComputedStyle(s),sr=s.getBoundingClientRect();const areaLeft=sr.left+parseFloat(cs.paddingLeft),areaRight=sr.right-parseFloat(cs.paddingRight);return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,areaLeft,areaRight}})()`);assert.ok(modal.top>=(fold.top?(fold.top+fold.bottom)/2:0)&&modal.bottom<=h,'modal physical region');
   if(style!=='wall'&&!fold.left){assert.ok(Math.abs((modal.left-modal.areaLeft)-(modal.areaRight-modal.right))<=2,`${pose} ${style} modal horizontally centered in usable area: ${JSON.stringify(modal)}`);}
   await click('关闭弹窗');await pause(360);
   const closedDrawerRight=await js("document.querySelector('.mv-drawer').getBoundingClientRect().right");
   assert.ok(closedDrawerRight<=0,`${pose} ${style} closed drawer did not exit left edge completely: right=${closedDrawerRight}`);
   if(style==='simple'&&theme==='light'&&!isTwoColPlayer){
    await click('展开歌词');await pause(250);
    const lyr=await js(`(()=>{const occ=window.miniVoiceOcclusions||[],collapseBtn=document.querySelector('.mv-lyrics>[aria-label="收起歌词"]'),icon=collapseBtn?.querySelector('svg')?.dataset.icon,btns=[...document.querySelectorAll('.mv-lyrics button')].filter(e=>!e.closest('.mv-lyric-lines')&&e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {cls:e.className,label:e.getAttribute('aria-label')||e.textContent,left:r.left,right:r.right,top:r.top,bottom:r.bottom};});return {icon,hit:btns.filter(r=>occ.some(o=>r.left<o.x+o.width&&r.right>o.x&&r.top<o.y+o.height&&r.bottom>o.y)),btns};})()`);
    assert.equal(lyr.icon,'collapse',`${pose} expanded lyrics button must switch to collapse icon`);
    assert.equal(lyr.hit.length,0,`${pose} expanded lyrics button intersects occlusion: ${JSON.stringify(lyr)}`);
    await click('收起歌词');await pause(200);
   }
   // Verify unified lyric tap feedback across Simple, Table-Player, and Wall!
   if(pose==='table-portrait'&&theme==='dark'&&style==='simple'){
    const tapLower=await js(`(async()=>{
     const rows=[...document.querySelectorAll('.mv-lyric-lines button[data-mv-feedback="lyric"]')];
     const target=rows.find(r=>r.dataset.active!=='true')||rows[0];
     const view=document.querySelector('.mv-lyric-lines'),beforeScroll=view.scrollTop;
     target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1,clientX:10,clientY:10}));
     const pressed=target.dataset.mvPressed==='true';
     await new Promise(r=>setTimeout(r,80));
     const cs=getComputedStyle(target),scaleWhilePressed=parseFloat(cs.scale)||1,bg=cs.backgroundColor;
     target.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:1,clientX:10,clientY:10}));
     target.click();
     await new Promise(r=>setTimeout(r,50));
     const activeNow=target.dataset.active==='true';
     await new Promise(r=>setTimeout(r,240));
     const movedScroll=Math.abs(view.scrollTop-beforeScroll)>1;
     return {count:rows.length,pressed,scaleWhilePressed,bg,activeNow,movedScroll};
    })()`);
    assert.ok(tapLower.count>2&&tapLower.pressed&&tapLower.scaleWhilePressed<.995&&tapLower.scaleWhilePressed>=.97&&tapLower.bg!=='rgba(0, 0, 0, 0)'&&tapLower.activeNow&&tapLower.movedScroll,`lower simple lyric tap feedback & immediate seek centering failed: ${JSON.stringify(tapLower)}`);
    const tapUpper=await js(`(async()=>{
     const rows=[...document.querySelectorAll('.mv-table-player .mv-synced-line[data-mv-feedback="lyric"]')];
     const target=rows.find(r=>r.dataset.active!=='true')||rows[0];
     target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:2,clientX:10,clientY:10}));
     const pressed=target.dataset.mvPressed==='true';
     await new Promise(r=>setTimeout(r,80));
     const cs=getComputedStyle(target),scaleWhilePressed=parseFloat(cs.scale)||1,bg=cs.backgroundColor;
     target.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:2,clientX:10,clientY:10}));
     target.click();
     await new Promise(r=>setTimeout(r,50));
     return {count:rows.length,pressed,scaleWhilePressed,bg,activeNow:target.dataset.active==='true'};
    })()`);
    assert.ok(tapUpper.count>0&&tapUpper.pressed&&tapUpper.scaleWhilePressed<.995&&tapUpper.bg!=='rgba(0, 0, 0, 0)'&&tapUpper.activeNow,`upper table-player lyric tap feedback failed: ${JSON.stringify(tapUpper)}`);
   }
   if(pose==='book-landscape'&&style==='library'){const panes=await js("(()=>{const l=document.querySelector('.mv-library').getBoundingClientRect(),p=document.querySelector('.mv-player-page').getBoundingClientRect();return {leftEnd:l.right,rightStart:p.left,rightEnd:p.right}})()");assert.ok(panes.leftEnd<=455.5&&panes.rightStart>=495.5&&w-panes.rightEnd<=22,'book catalog and player avoid fold and utilize full right width');}
   fs.writeFileSync(path.join(out,`${pose}-${style}-${theme}.png`),(await win.webContents.capturePage()).toPNG());rows.push({pose,style,theme,bounds,drawer,modal});
  }
 }
 fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(rows,null,2));console.log('PASS 48 pose/style/theme cells, flush 2-col landscape player, hidden landscape expand button, and unified lyric tap feedback');win.destroy();app.exit(0);
}catch(e){console.error(e);fs.writeFileSync(path.join(out,'failed.json'),JSON.stringify({error:e.message,rows},null,2));win?.destroy();app.exit(1);}});
